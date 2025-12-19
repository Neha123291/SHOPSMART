import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

function CartPage() {
  const navigate = useNavigate();
  const { cart, removeFromCart, updateQuantity, getTotal } = useCart();

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h2 className="text-2xl font-bold mb-4">Your cart is empty</h2>
        <p className="text-gray-600 mb-6">Add some products to get started!</p>
        <button
          onClick={() => navigate('/')}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

      <div className="space-y-4">
        {cart.map((item) => {
          const itemId = item.productId || item.id;
          return (
            <div key={itemId} className="flex gap-4 bg-white p-4 rounded-lg shadow">
              <img
                src={item.imageUrl || 'https://via.placeholder.com/100'}
                alt={item.name}
                className="w-24 h-24 object-cover rounded"
              />
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{item.name}</h3>
                <p className="text-gray-600 text-sm mb-2">{item.category}</p>
                <p className="text-blue-600 font-bold">${item.price.toFixed(2)}</p>
                
                <div className="flex items-center gap-3 mt-3">
                  <button
                    onClick={() => updateQuantity(itemId, item.quantity - 1)}
                    className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
                  >
                    -
                  </button>
                  <span className="px-4 font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(itemId, item.quantity + 1)}
                    className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
                  >
                    +
                  </button>
                </div>
              </div>
              
              <div className="text-right flex flex-col justify-between">
                <p className="font-bold text-lg">${(item.price * item.quantity).toFixed(2)}</p>
                <button
                  onClick={() => removeFromCart(itemId)}
                  className="text-red-600 text-sm hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 bg-white p-6 rounded-lg shadow">
        <div className="flex justify-between items-center mb-4">
          <span className="text-lg">Subtotal:</span>
          <span className="text-lg font-semibold">${getTotal().toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center mb-4">
          <span className="text-lg">Shipping:</span>
          <span className="text-lg font-semibold">FREE</span>
        </div>
        <div className="border-t pt-4 flex justify-between items-center mb-6">
          <span className="text-xl font-bold">Total:</span>
          <span className="text-2xl font-bold text-blue-600">${getTotal().toFixed(2)}</span>
        </div>
        
        <div className="flex gap-4">
          <button
            onClick={() => navigate('/')}
            className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition font-semibold"
          >
            Continue Shopping
          </button>
          <button
            onClick={() => navigate('/checkout')}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
          >
            Proceed to Checkout
          </button>
        </div>
      </div>
    </div>
  );
}

export default CartPage;