from django.contrib import admin
from .models import Category, Product, Order, OrderItem, ReturnRequest

admin.site.register(Category)
admin.site.register(Product)
class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "customer", "status", "total_amount", "created_at")
    list_filter = ("status",)
    inlines = [OrderItemInline]
admin.site.register(Order, OrderAdmin)
@admin.action(description="Approve selected return requests")
def approve_returns(modeladmin, request, queryset):
    queryset.filter(status="REQUESTED").update(status="APPROVED")
@admin.register(ReturnRequest)
class ReturnAdmin(admin.ModelAdmin):
    list_display = ("id", "customer", "order_item", "status", "created_at")
    list_filter = ("status",)
    actions = [approve_returns]
