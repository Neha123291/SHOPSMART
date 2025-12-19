const { dynamo } = require("../lib/db");
const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const SNS_TOPIC_ARN = process.env.SNS_TOPIC_ARN;
const LOW_STOCK_THRESHOLD = parseInt(process.env.LOW_STOCK_THRESHOLD || "20", 10);

const snsClient = new SNSClient({ region: process.env.AWS_REGION || "us-east-1" });

/**
 * Inventory Check Lambda
 * Scans all products and sends SNS alerts for low stock items
 * Prevents spam by only alerting once per product until stock is replenished
 */
exports.handler = async (event) => {
  console.log("Starting inventory check...");
  
  try {
    // Scan all products
    const params = {
      TableName: PRODUCTS_TABLE,
    };
    
    const result = await dynamo.scan(params);
    const products = result.Items || [];
    
    console.log(`Scanned ${products.length} products`);
    
    // Find products with low stock
    const lowStockProducts = products.filter(product => {
      const stock = product.stock || 0;
      return stock < LOW_STOCK_THRESHOLD && stock >= 0; // Only alert if stock is valid
    });
    
    console.log(`Found ${lowStockProducts.length} products with low stock`);
    
    // Send alerts for products that haven't been alerted recently
    const alertsSent = [];
    
    for (const product of lowStockProducts) {
      const productId = product.productId;
      const productName = product.name || "Unknown Product";
      const stock = product.stock || 0;
      const lastAlertSent = product.lastLowStockAlertAt;
      
      // Check if we should send an alert
      // Only alert if:
      // 1. No alert has been sent before (lastLowStockAlertAt doesn't exist), OR
      // 2. Last alert was more than 8 hours ago (to prevent spam)
      const shouldAlert = !lastAlertSent || 
        (new Date().getTime() - new Date(lastAlertSent).getTime()) > 8 * 60 * 60 * 1000;
      
      if (shouldAlert) {
        try {
          // Send SNS notification
          const message = `🚨 LOW STOCK ALERT\n\n` +
            `Product: ${productName}\n` +
            `Product ID: ${productId}\n` +
            `Current Stock: ${stock}\n` +
            `Threshold: ${LOW_STOCK_THRESHOLD}\n` +
            `Time: ${new Date().toISOString()}\n\n` +
            `Please replenish stock soon!`;
          
          const publishParams = {
            TopicArn: SNS_TOPIC_ARN,
            Subject: `Low Stock Alert: ${productName}`,
            Message: message,
          };
          
          await snsClient.send(new PublishCommand(publishParams));
          
          // Update product to mark alert as sent
          const updateParams = {
            TableName: PRODUCTS_TABLE,
            Key: {
              productId: productId,
            },
            UpdateExpression: "SET lastLowStockAlertAt = :alertTime, updatedAt = :updatedAt",
            ExpressionAttributeValues: {
              ":alertTime": new Date().toISOString(),
              ":updatedAt": new Date().toISOString(),
            },
          };
          
          await dynamo.update(updateParams);
          
          alertsSent.push({ productId, productName, stock });
          console.log(`Alert sent for product: ${productName} (${productId}) - Stock: ${stock}`);
        } catch (error) {
          console.error(`Failed to send alert for product ${productId}:`, error);
          // Continue with other products even if one fails
        }
      } else {
        console.log(`Skipping alert for ${productName} - alert sent recently`);
      }
    }
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Inventory check completed",
        totalProducts: products.length,
        lowStockCount: lowStockProducts.length,
        alertsSent: alertsSent.length,
        lowStockProducts: lowStockProducts.map(p => ({
          productId: p.productId,
          name: p.name,
          stock: p.stock || 0
        })),
        alertsSent: alertsSent
      })
    };
  } catch (error) {
    console.error("Inventory check error:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Failed to check inventory",
        message: error.message
      })
    };
  }
};


