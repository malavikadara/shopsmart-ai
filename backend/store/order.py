from rest_framework import serializers
from .orderItem import OrderItemSerializer
from .models import Order

class OrderSerializer(serializers.ModelSerializer):
    items=OrderItemSerializer(many=True,read_only=True)
    class Meta:
        model=Order
        fields= ("id", "status", "total_amount", "shipping_address", "created_at", "items")
        read_only_fields = ("total_amount", "created_at")