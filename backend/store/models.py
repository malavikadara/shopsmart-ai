from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator


class Category(models.Model):
  name=models.CharField(max_length=100, unique=True)
  slug=models.SlugField(unique=True)
  def __str__(self): 
      return self.name

  
class Product(models.Model):
    category=models.ForeignKey(Category,on_delete=models.PROTECT,related_name="products")
    name=models.CharField(max_length=200)
    description=models.TextField(blank=True)
    sku=models.CharField(max_length=64,unique=True)
    price=models.DecimalField(max_digits=10,decimal_places=2)
    stock=models.PositiveIntegerField(default=0)
    image_url=models.URLField(blank=True)   
    is_active=models.BooleanField(default=True)
    created_at=models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return self.name

class Order(models.Model):
    class Status(models.TextChoices):
        PLACED="Placed","PLACED"
        PROCESSING="Processing","PROCESSING"
        SHIPPED="Shipped","SHIPPED"
        DELIVERED="Delivered","DELIVERED"
        CANCELLED="Cancelled","CANCELLED"
    customer=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.PROTECT,related_name='orders')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PLACED)
    total_amount=models.DecimalField(max_digits=12,decimal_places=2,default=0)
    shipping_address=models.TextField()
    created_at=models.DateField(auto_now_add=True)


class OrderItem(models.Model):
    order=models.ForeignKey(Order,on_delete=models.CASCADE,related_name="items")
    product=models.ForeignKey(Product,on_delete=models.PROTECT)
    quantity=models.PositiveIntegerField(validators=[MinValueValidator(1)])
    unit_price=models.DecimalField(max_digits=12,decimal_places=2)

class ReturnRequest(models.Model):
    class Status(models.TextChoices):
        REQUESTED = "REQUESTED", "Requested"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        REFUNDED = "REFUNDED", "Refunded"
    order_item=models.ForeignKey(OrderItem,on_delete=models.PROTECT,related_name="returns")
    customer=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.PROTECT)
    reason=models.TextField()
    status=models.CharField(max_length=20,choices=Status.choices,default=Status.REQUESTED)
    created_at=models.DateField(auto_now=True)
 
 
 






     
