import React from 'react';
import { useNavigate } from 'react-router-dom';

function ProductCard({ product }) {
  const navigate = useNavigate();
  
  // Use productId if available, fallback to id for backward compatibility
  const productId = product.productId || product.id;

  return (
    <div
      onClick={() => navigate(`/product/${productId}`)}
      className="bg-white rounded-lg shadow hover:shadow-lg transition cursor-pointer"
    >
      <img
        src={product.imageUrl || 'https://via.placeholder.com/400'}
        alt={product.name}
        className="w-full h-48 object-cover rounded-t-lg"
      />
      <div className="p-4">
        <h3 className="font-bold text-lg mb-2">{product.name}</h3>
        <p className="text-sm text-gray-600 mb-2 line-clamp-2">
          {product.description}
        </p>
        <p className="text-sm text-gray-500 mb-2">{product.category}</p>
        <div className="flex justify-between items-center">
          <p className="text-2xl font-bold text-blue-600">${product.price}</p>
          <p className="text-sm text-gray-500">Stock: {product.stock}</p>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;