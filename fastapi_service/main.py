import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from core.database import AsyncSessionLocal
from routers.chat import router as chat_router


async def _keep_db_warm():
    """Keep Neon/PostgreSQL connection pool warm so queries stay ~0.4s instead of 8-15s cold starts."""
    while True:
        try:
            async with AsyncSessionLocal() as db:
                await db.execute(text("SELECT 1"))
        except Exception:
            pass
        await asyncio.sleep(60)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(_keep_db_warm())
    try:
        yield
    finally:
        task.cancel()


app = FastAPI(
    title='SaaS Chatbot AI Service',
    version='1.0.0',
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(chat_router, prefix='/chat', tags=['chat'])


@app.get('/')
async def root():
    return {'message': 'FastAPI AI Service running'}
