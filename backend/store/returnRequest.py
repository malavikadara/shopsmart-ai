from rest_framework import serializers
from .models import ReturnRequest

class ReturnRequestSerializer(serializers.ModelSerializer):
    order_id=serializers.IntegerField(source="order_item.order_id", read_only=True)
    class Meta:
        model=ReturnRequest
        fields = ("id", "order_item", "order_id", "reason", "status", "created_at")
        read_only_fields = ("status", "created_at", "customer")
