import { MongoClient } from 'mongodb';
import { authenticate } from './auth.js';
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || 'jitesh_petrochemicals';
// --- MongoDB Connection (cached for performance) ---
let cachedClient = null;
let cachedDb = null;
async function connectToDatabase() {
    if (cachedClient && cachedDb) {
        return { client: cachedClient, db: cachedDb };
    }
    if (!MONGODB_URI) {
        throw new Error('MONGODB_URI environment variable is not set');
    }
    const client = await MongoClient.connect(MONGODB_URI);
    const db = client.db(MONGODB_DB);
    cachedClient = client;
    cachedDb = db;
    console.log('✓ Connected to MongoDB Atlas');
    return { client, db };
}
// --- Helper: Format & sanitize product data ---
function formatProduct(raw) {
    let id = raw.id;
    if (!id) {
        id = raw.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }
    let category = raw.category || 'OZONE INDUSTRIAL';
    if (!category.startsWith('OZONE ')) {
        category = 'OZONE ' + category.toUpperCase();
    }
    return {
        id,
        name: raw.name,
        category,
        price: raw.price || 'Contact for Price',
        priceUnit: raw.priceUnit || '/ Bulk Inquiry',
        image: raw.image,
        description: raw.description || '',
        specs: raw.specs || [],
        features: raw.features || [],
    };
}
// ============================================================
// GET /api/products          → All products
// GET /api/products/:id      → Single product
// ============================================================
export async function getProducts(req, res) {
    try {
        const { db } = await connectToDatabase();
        const { id } = req.params;
        if (id) {
            const product = await db.collection('products').findOne({ id });
            if (!product) {
                return res.status(404).json({ message: 'Product not found' });
            }
            // Remove MongoDB's internal _id from response
            const { _id, ...productData } = product;
            return res.status(200).json(productData);
        }
        const products = await db.collection('products').find({}).toArray();
        // Remove _id from all products
        const cleaned = products.map(({ _id, ...p }) => p);
        return res.status(200).json(cleaned);
    } catch (error) {
        console.error('GET /api/products error:', error.message);
        return res.status(500).json({ message: error.message || 'Internal Server Error' });
    }
}
// ============================================================
// POST /api/products         → Create new product (Auth required)
// ============================================================
export async function createProduct(req, res) {
    try {
        const { db } = await connectToDatabase();
        const rawProduct = req.body;
        if (!rawProduct.name) {
            return res.status(400).json({ message: 'Product name is required' });
        }
        const formatted = formatProduct(rawProduct);
        // Check for duplicate
        const existing = await db.collection('products').findOne({ id: formatted.id });
        if (existing) {
            return res.status(400).json({ message: `Product with id "${formatted.id}" already exists` });
        }
        await db.collection('products').insertOne(formatted);
        const { _id, ...result } = formatted;
        return res.status(201).json(result);
    } catch (error) {
        console.error('POST /api/products error:', error.message);
        return res.status(500).json({ message: error.message || 'Internal Server Error' });
    }
}
// ============================================================
// PUT /api/products/:id      → Update product (Auth required)
// ============================================================
export async function updateProduct(req, res) {
    try {
        const { db } = await connectToDatabase();
        const { id } = req.params;
        const rawProduct = req.body;
        if (!id) {
            return res.status(400).json({ message: 'Product ID is required' });
        }
        const formatted = formatProduct({ ...rawProduct, id });
        const result = await db.collection('products').findOneAndUpdate(
            { id },
            { $set: formatted },
            { returnDocument: 'after' }
        );
        if (!result) {
            return res.status(404).json({ message: 'Product not found' });
        }
        const { _id, ...updatedProduct } = result;
        return res.status(200).json(updatedProduct);
    } catch (error) {
        console.error('PUT /api/products/:id error:', error.message);
        return res.status(500).json({ message: error.message || 'Internal Server Error' });
    }
}
// ============================================================
// DELETE /api/products/:id   → Delete product (Auth required)
// ============================================================
export async function deleteProduct(req, res) {
    try {
        const { db } = await connectToDatabase();
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({ message: 'Product ID is required' });
        }
        const result = await db.collection('products').deleteOne({ id });
        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }
        return res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        console.error('DELETE /api/products/:id error:', error.message);
        return res.status(500).json({ message: error.message || 'Internal Server Error' });
    }
}
// Export authenticate middleware for use in routes
export { authenticate };