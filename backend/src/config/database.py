from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import ServerSelectionTimeoutError
import os
from dotenv import load_dotenv

load_dotenv()

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "med_reminder_db")

class MongoDB:
    client: AsyncIOMotorClient = None
    db = None

mongodb = MongoDB()

async def connect_to_mongo():
    try:
        mongodb.client = AsyncIOMotorClient(MONGO_URL)
        mongodb.db = mongodb.client[DB_NAME]
        await mongodb.client.admin.command('ping')
        print(f"✅ Connected to MongoDB: {DB_NAME}")
    except ServerSelectionTimeoutError as e:
        print(f"❌ Could not connect to MongoDB: {e}")
        raise

async def close_mongo_connection():
    if mongodb.client:
        mongodb.client.close()
        print("✅ MongoDB connection closed")

async def get_database():
    return mongodb.db
