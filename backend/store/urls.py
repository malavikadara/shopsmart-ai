from rest_framework.routers import DefaultRouter
from django.urls import path,include
from .views import CategoryViewSet, OrderViewSet, ProductViewSet, RegisterView, health, ReturnViewSet, CustomTokenObtainPairView
from rest_framework_simplejwt.views import (
    TokenRefreshView,
)
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

router=DefaultRouter()
router.register("category",CategoryViewSet)
router.register("products",ProductViewSet)
router.register("returns", ReturnViewSet, basename="returns")
router.register("orders", OrderViewSet, basename="orders")

urlpatterns = [
    path("health/", health),
    path("auth/register",RegisterView.as_view()),
    path("", include(router.urls)),
     path(
        "api/auth/login/",
        CustomTokenObtainPairView.as_view(),
        name="token_obtain_pair",
    ),

    path(
        "api/auth/token/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh",
    ),
    path('schema/', SpectacularAPIView.as_view(), name='schema'),
    
    # Interactive Swagger UI
    path('docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    
    # Optional: ReDoc UI
    path('redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

]
