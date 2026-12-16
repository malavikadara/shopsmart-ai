from rest_framework import generics,permissions,viewsets,status
from django.db import transaction
from django.db.models import F
from rest_framework.response import Response
from decimal import Decimal
from .models import Category,Product,Order,OrderItem,ReturnRequest
from .register import RegisterSerializers
from .category import CategorySerializer
from .product import ProductSerializer
from .order import OrderSerializer
from .returnRequest import ReturnRequestSerializer
from .createOrder import CreateOrderSerializer
from rest_framework.exceptions import ValidationError,PermissionDenied
from .permissions import IsAdminOrReadOnly
from datetime import timedelta
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiResponse
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["username"] = user.username
        token["is_staff"] = user.is_staff
        token["is_superuser"] = user.is_superuser
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = {
            "id": self.user.id,
            "username": self.user.username,
            "is_staff": self.user.is_staff,
            "is_superuser": self.user.is_superuser,
        }
        return data

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


@extend_schema(
    tags=["Auth"],
    summary="Register a new user",
    description="Register a new customer account with username, email, and password.",
    responses={201: RegisterSerializers},
)
class RegisterView(generics.CreateAPIView):
    serializer_class=RegisterSerializers
    permission_classes = [permissions.AllowAny]

@extend_schema_view(
    list=extend_schema(tags=["Categories"], summary="List all product categories"),
    retrieve=extend_schema(tags=["Categories"], summary="Retrieve category details by ID"),
    create=extend_schema(tags=["Categories"], summary="Create a category (Admin only)"),
    update=extend_schema(tags=["Categories"], summary="Update a category (Admin only)"),
    partial_update=extend_schema(tags=["Categories"], summary="Partially update a category (Admin only)"),
    destroy=extend_schema(tags=["Categories"], summary="Delete a category (Admin only)"),
)
class CategoryViewSet(viewsets.ModelViewSet):
    queryset=Category.objects.all().order_by("name")
    serializer_class=CategorySerializer
    permission_classes=[IsAdminOrReadOnly]

@extend_schema_view(
    list=extend_schema(tags=["Products"], summary="List all active products"),
    retrieve=extend_schema(tags=["Products"], summary="Retrieve product details by ID"),
    create=extend_schema(tags=["Products"], summary="Create a product (Admin only)"),
    update=extend_schema(tags=["Products"], summary="Update a product (Admin only)"),
    partial_update=extend_schema(tags=["Products"], summary="Partially update a product (Admin only)"),
    destroy=extend_schema(tags=["Products"], summary="Delete a product (Admin only)"),
)
class ProductViewSet(viewsets.ModelViewSet):
    queryset=Product.objects.filter(is_active=True).select_related("category").order_by("-created_at")
    serializer_class=ProductSerializer
    permission_classes=[IsAdminOrReadOnly]

#view and place new orders
@extend_schema_view(
    list=extend_schema(tags=["Orders"], summary="List orders"),
    retrieve=extend_schema(tags=["Orders"], summary="Retrieve order details by ID"),
    create=extend_schema(
        tags=["Orders"],
        summary="Place a new order",
        request=CreateOrderSerializer,
        responses={201: OrderSerializer},
    ),
    update=extend_schema(tags=["Orders"], summary="Update an order"),
    partial_update=extend_schema(tags=["Orders"], summary="Partially update an order (e.g. status)"),
    destroy=extend_schema(tags=["Orders"], summary="Delete an order"),
)
class OrderViewSet(viewsets.ModelViewSet):
    permission_classes=[permissions.IsAuthenticated]
    serializer_class=OrderSerializer
    def get_queryset(self):
        user = self.request.user
        queryset = Order.objects.prefetch_related("items__product").order_by("-created_at")
        if user.is_staff or user.is_superuser:
            return queryset
        return queryset.filter(customer=user)

    def create(self,request,*args,**kwargs):
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        #create the order
        with transaction.atomic():
            order = Order.objects.create(customer=request.user, shipping_address=serializer.validated_data["shipping_address"])
            total = Decimal("0.00")
            for item in serializer.validated_data["items"]:
                product_id, quantity = item["product_id"], item["quantity"]
                try:
                    #select_for_update() we used for the concurrent operations
                    product=Product.objects.select_for_update().get(
                    pk=product_id
                )
                except Product.DoesNotExist:
                    return Response(
                        {"detail":f"Product {product_id} not found"}

                    )
                if product.stock<quantity:
                    raise ValidationError(
                        f"Insuffiecient Stock for {product.name}"
                    )

                #update product stock
                Product.objects.filter(pk=product.pk).update(
                    stock=F("stock")-quantity
                )
                OrderItem.objects.create(order=order,product=product,quantity=quantity,unit_price=product.price
                )
                total+=product.price*quantity
            #save the final total

            order.total_amount=total
            order.save(update_fields=["total_amount"])
        return Response(OrderSerializer(order).data,status=status.HTTP_201_CREATED)


@extend_schema_view(
    list=extend_schema(tags=["Returns"], summary="List return requests"),
    retrieve=extend_schema(tags=["Returns"], summary="Retrieve a return request by ID"),
    create=extend_schema(tags=["Returns"], summary="Submit a return request for an order item"),
    update=extend_schema(tags=["Returns"], summary="Update a return request"),
    partial_update=extend_schema(tags=["Returns"], summary="Partially update a return request"),
    destroy=extend_schema(tags=["Returns"], summary="Delete or cancel a return request"),
)
class ReturnViewSet(viewsets.ModelViewSet):
    serializer_class=ReturnRequestSerializer
    permission_classes=[permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = ReturnRequest.objects.select_related("order_item__order")
        if user.is_staff or user.is_superuser:
            return queryset
        return queryset.filter(customer=user)

    def perform_create(self,serializer):
        item=serializer.validated_data["order_item"]
        if item.order.customer_id != self.request.user.id:
            raise PermissionDenied("You can only return items from your own orders.")
        if item.order.status not in (Order.Status.DELIVERED, "DELIVERED"):
            raise ValidationError("Only delivered items can be returned")
        order_date = item.order.created_at
        if hasattr(order_date, "date"):
            order_date = order_date.date()
        if order_date < timezone.now().date() - timedelta(days=30):
            raise ValidationError("Return window has expired (30 days).")
        if item.returns.exists():
            raise ValidationError("This product has already been submitted for return and is not eligible for another return.")

        serializer.save(customer=self.request.user)

@extend_schema(
    tags=["Health"],
    summary="Health check",
    description="Service health check endpoint.",
    responses={200: OpenApiResponse(description="Service status response")},
)
@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def health(request):
    return Response({"service": "shopsmart-django", "status": "ok"})
        






    



        
        
        
        
        
        
        
        
        
        
        
        
        
        
           
