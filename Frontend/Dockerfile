# Stage 1: Build React frontend
FROM node:22-alpine AS builder

WORKDIR /app

# Copy dependency files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy frontend source code
COPY . .

# Optional API URL build argument for Vite
ARG VITE_BACKEND_API_URL=http://localhost:5000/api
ENV VITE_BACKEND_API_URL=$VITE_BACKEND_API_URL

# Build production frontend
RUN npm run build

# Stage 2: Serve production files
FROM node:22-alpine AS production

WORKDIR /app

# Install lightweight static server
RUN npm install -g serve

# Copy production build
COPY --from=builder /app/dist ./dist

# Container port
EXPOSE 3000

# Start frontend server
CMD ["sh", "-c", "serve -s dist -l tcp://0.0.0.0:${PORT:-3000}"]
