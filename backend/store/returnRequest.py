from rest_framework import serializers
from .models import ReturnRequest, OrderItem

class ReturnRequestSerializer(serializers.ModelSerializer):
    order_item_id = serializers.PrimaryKeyRelatedField(
        queryset=OrderItem.objects.all(), source="order_item"
    )
    product_name = serializers.CharField(source="order_item.product.name", read_only=True)
    order_id = serializers.IntegerField(source="order_item.order_id", read_only=True)
    customer_username = serializers.CharField(source="customer.username", read_only=True)
    unit_price = serializers.DecimalField(source="order_item.unit_price", max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = ReturnRequest
        fields = ("id", "order_item_id", "order_id", "product_name", "customer_username", "unit_price", "reason", "status", "created_at")
        read_only_fields = ("created_at", "customer")

    def validate_status(self, value):
        request = self.context.get("request")
        if request and not (request.user.is_staff or request.user.is_superuser):
            instance = getattr(self, "instance", None)
            if instance and instance.status != value:
                raise serializers.ValidationError("Only staff members can update the return status.")
        return value
