// All API URLs must be provided via environment variables for security
// Set these in your .env file (not committed to git)
const CLOUDFRONT_BASE = import.meta.env.VITE_CLOUDFRONT_URL || '';

// Use environment variable if set, otherwise use CloudFront base URL
// If neither is set, throw an error to prevent accidental deployment with missing config
const AUTH_API_URL = import.meta.env.VITE_AUTH_API_URL || (CLOUDFRONT_BASE ? `${CLOUDFRONT_BASE}/auth` : '');
const PRODUCTS_API_URL = import.meta.env.VITE_PRODUCTS_API_URL || (CLOUDFRONT_BASE ? `${CLOUDFRONT_BASE}/products` : '');
const ORDERS_API_URL = import.meta.env.VITE_ORDERS_API_URL || (CLOUDFRONT_BASE ? `${CLOUDFRONT_BASE}/orders` : '');
const FEEDBACK_API_URL = import.meta.env.VITE_FEEDBACK_API_URL || (CLOUDFRONT_BASE ? `${CLOUDFRONT_BASE}/feedback` : '');

// Validate that at least CloudFront URL is set
if (!CLOUDFRONT_BASE && !import.meta.env.VITE_AUTH_API_URL) {
  console.error('Error: VITE_CLOUDFRONT_URL or VITE_AUTH_API_URL must be set in environment variables');
}

// Mock data import removed - no fallback to mock products

// Helper function to get auth token
const getAuthToken = () => {
  return localStorage.getItem('token');
};

// Helper function for API calls with mock data fallback
const apiCall = async (endpoint, options = {}) => {
  const token = getAuthToken();
  
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  };

  // Determine which API base URL to use based on endpoint
  let baseUrl;
  if (endpoint.startsWith('/auth/')) {
    baseUrl = AUTH_API_URL;
  } else if (endpoint.startsWith('/products')) {
    baseUrl = PRODUCTS_API_URL;
  } else if (endpoint.startsWith('/orders')) {
    baseUrl = ORDERS_API_URL;
  } else if (endpoint.startsWith('/feedback')) {
    baseUrl = FEEDBACK_API_URL;
  } else {
    baseUrl = AUTH_API_URL;
  }

  try {
    const response = await fetch(`${baseUrl}${endpoint}`, config);
    
    // Check if response is ok (status 200-299)
    if (!response.ok) {
      let errorMessage = 'API request failed';
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
      } catch (e) {
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }
    
    // Parse JSON response
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('API Error:', error);
    console.error('Endpoint:', `${baseUrl}${endpoint}`);
    console.error('Error details:', error.message);
    
    // Handle network errors (ERR_NAME_NOT_RESOLVED, CORS, etc.)
    if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
      const networkError = new Error(`Network error: Unable to connect to ${baseUrl}${endpoint}. Please check your internet connection and ensure the API is deployed.`);
      console.error(networkError.message);
      throw networkError;
    }
    
    // Re-throw the error - no mock data fallback
    throw error;
  }
};

// Authentication APIs
export const login = async (email, password) => {
  try {
    const response = await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    
    // Backend returns { message, user, token }
    if (!response.user || !response.token) {
      throw new Error('Invalid response from server: missing user or token');
    }
    
    return {
      user: response.user,
      token: response.token,
    };
  } catch (error) {
    console.error('Login API error:', error);
    throw error;
  }
};

export const register = async (userData) => {
  try {
    const response = await apiCall('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    
    // Backend returns { message, user, token }
    if (!response.user || !response.token) {
      throw new Error('Invalid response from server: missing user or token');
    }
    
    return {
      user: response.user,
      token: response.token,
    };
  } catch (error) {
    console.error('Register API error:', error);
    throw error;
  }
};

// Product APIs
export const fetchProducts = async () => {
  const response = await apiCall('/products');
  // Backend returns { products: [...], count: ... }
  return response.products || response || [];
};

export const fetchProductById = async (id) => {
  try {
    const response = await apiCall(`/products/${id}`);
    // Backend returns { product: {...} }
    const product = response.product || response;
    
    if (!product) {
      throw new Error('Product not found');
    }
    
    return product;
  } catch (error) {
    console.error('Error fetching product:', error);
    // Don't fallback to mock data - throw the actual error
    throw error;
  }
};

export const createProduct = async (productData) => {
  return apiCall('/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  });
};

export const updateProduct = async (id, productData) => {
  return apiCall(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(productData),
  });
};

export const deleteProduct = async (id) => {
  return apiCall(`/products/${id}`, {
    method: 'DELETE',
  });
};

// Get pre-signed upload URL for image
export const getUploadUrl = async (fileName, contentType) => {
  return apiCall('/products/image/upload-url', {
    method: 'POST',
    body: JSON.stringify({ fileName, contentType }),
  });
};

// Order APIs
export const fetchOrders = async () => {
  const response = await apiCall('/orders');
  // Backend returns { orders: [...], count: ... }
  return response.orders || response || [];
};

export const fetchOrderById = async (id) => {
  const response = await apiCall(`/orders/${id}`);
  // Backend returns { order: {...} } or order directly
  return response.order || response;
};

export const createOrder = async (orderData) => {
  return apiCall('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  });
};

export const updateOrderStatus = async (id, status) => {
  return apiCall(`/orders/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
};

// Feedback APIs
export const fetchFeedback = async () => {
  return apiCall('/feedback');
};

export const submitFeedback = async (orderId, feedbackText) => {
  return apiCall('/feedback', {
    method: 'POST',
    body: JSON.stringify({ orderId, feedback: feedbackText }),
  });
};