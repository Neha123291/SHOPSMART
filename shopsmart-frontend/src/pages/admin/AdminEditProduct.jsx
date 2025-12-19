import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchProductById, updateProduct, getUploadUrl } from '../../services/api';

function AdminEditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadedImageKey, setUploadedImageKey] = useState(null);
  const [currentImageUrl, setCurrentImageUrl] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    stock: '',
    imageUrl: '',
    imageKey: ''
  });

  useEffect(() => {
    loadProduct();
  }, [id]);

  const loadProduct = async () => {
    try {
      const data = await fetchProductById(id);
      
      // Handle both product object and nested response
      const product = data.product || data;
      
      if (!product || !product.name) {
        throw new Error('Product data is invalid');
      }
      
      setFormData({
        name: product.name || '',
        description: product.description || '',
        price: product.price !== undefined && product.price !== null ? product.price.toString() : '',
        category: product.category || '',
        stock: product.stock !== undefined && product.stock !== null ? product.stock.toString() : '0',
        imageUrl: product.imageUrl || '',
        imageKey: product.imageKey || '' // Store imageKey for potential updates
      });
      
      // Set current image URL for display
      if (product.imageUrl && product.imageUrl.startsWith('http')) {
        setCurrentImageUrl(product.imageUrl);
      }
    } catch (error) {
      console.error('Error loading product:', error);
      console.error('Error details:', error.message, error.response);
      alert(`Failed to load product: ${error.message || 'Unknown error'}`);
      navigate('/admin/products');
    } finally {
      setLoadingProduct(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        return;
      }
      setSelectedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageUpload = async () => {
    if (!selectedFile) {
      alert('Please select an image file first');
      return;
    }

    setUploading(true);
    try {
      // Step 1: Get pre-signed upload URL from backend
      const { imageKey, uploadUrl } = await getUploadUrl(selectedFile.name, selectedFile.type);
      
      // Step 2: Upload file directly to S3 using pre-signed URL
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: selectedFile,
        headers: {
          'Content-Type': selectedFile.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload image to S3');
      }

      // Step 3: Store imageKey in formData and show success
      setFormData({ ...formData, imageKey });
      setUploadedImageKey(imageKey);
      setCurrentImageUrl(null); // Clear old image URL
      
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload image. Please try again or use Image URL field.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setImagePreview(null);
    setUploadedImageKey(null);
    setFormData({ ...formData, imageUrl: '', imageKey: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Ensure stock is properly parsed - handle empty string as 0
      const stockValue = formData.stock === '' || formData.stock === undefined 
        ? 0 
        : parseInt(String(formData.stock).trim(), 10);
      
      // Validate stock is a valid number
      if (isNaN(stockValue) || stockValue < 0) {
        alert('Please enter a valid stock quantity (0 or greater)');
        setLoading(false);
        return;
      }

      await updateProduct(id, {
        ...formData,
        price: parseFloat(formData.price),
        stock: stockValue
      });
      alert('Product updated successfully!');
      navigate('/admin/products');
    } catch (error) {
      alert('Failed to update product. Please try again.');
      console.error('Update error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loadingProduct) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl">Loading product...</div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Edit Product</h1>

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow space-y-6">
        <div>
          <label htmlFor="name" className="block font-semibold mb-2">Product Name *</label>
          <input
            id="name"
            type="text"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter product name"
          />
        </div>

        <div>
          <label htmlFor="description" className="block font-semibold mb-2">Description *</label>
          <textarea
            id="description"
            name="description"
            required
            value={formData.description}
            onChange={handleChange}
            rows="4"
            className="w-full border border-gray-300 rounded-lg px-4 py-2 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter product description"
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label htmlFor="price" className="block font-semibold mb-2">Price ($) *</label>
            <input
              id="price"
              type="number"
              name="price"
              required
              step="0.01"
              min="0"
              value={formData.price}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0.00"
            />
          </div>
          <div>
            <label htmlFor="stock" className="block font-semibold mb-2">Stock Quantity *</label>
            <input
              id="stock"
              type="number"
              name="stock"
              required
              min="0"
              value={formData.stock}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0"
            />
          </div>
        </div>

        <div>
          <label htmlFor="category" className="block font-semibold mb-2">Category *</label>
          <input
            id="category"
            type="text"
            name="category"
            required
            value={formData.category}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="e.g., Electronics, Accessories"
          />
        </div>

        <div>
          <label className="block font-semibold mb-2">Product Image</label>
          
          {/* Current Image Display */}
          {currentImageUrl && !imagePreview && (
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Current Image:</p>
              <img
                src={currentImageUrl}
                alt="Current product"
                className="max-w-xs max-h-48 border border-gray-300 rounded-lg object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}

          {/* Image Upload Section */}
          <div className="mb-4 border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
            <div className="flex items-center gap-4 mb-3">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
                ref={fileInputRef}
                id="image-upload-edit"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 active:bg-blue-800 transition font-semibold cursor-pointer shadow-md"
                style={{ display: 'block' }}
              >
                📤 {selectedFile ? 'Change Image' : 'Upload New Image'}
              </button>
              
              {selectedFile && (
                <>
                  <button
                    type="button"
                    onClick={handleImageUpload}
                    disabled={uploading}
                    className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition font-semibold"
                  >
                    {uploading ? 'Uploading...' : 'Upload to S3'}
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition font-semibold"
                  >
                    Remove
                  </button>
                </>
              )}
            </div>
            
            {imagePreview && (
              <div className="mt-3">
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-w-xs max-h-48 border border-gray-300 rounded-lg object-contain"
                  />
                  {uploadedImageKey && (
                    <div className="absolute top-2 right-2 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
                      ✅ Uploaded
                    </div>
                  )}
                </div>
                <div className="mt-2 text-xs">
                  {uploadedImageKey ? (
                    <div className="space-y-1">
                      <p className="text-green-600 font-semibold">
                        Image uploaded successfully!
                      </p>
                      <p className="text-gray-500">
                        {selectedFile?.name} ({(selectedFile?.size / 1024).toFixed(2)} KB)
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-gray-500">
                        Selected: {selectedFile?.name} ({(selectedFile?.size / 1024).toFixed(2)} KB)
                      </p>
                      <p className="text-orange-600 mt-1">
                        ⚠️ Click "Upload to S3" to upload the image
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          
          <p className="text-xs text-gray-500 mt-2">
            Upload a new image file to replace the current product image
          </p>
        </div>

        <div className="flex gap-4 pt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition font-semibold"
          >
            {loading ? 'Updating...' : 'Update Product'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-400 transition font-semibold"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminEditProduct;