FROM node:22-alpine

WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy backend source code
COPY . .

# Ensure runtime directories exist
RUN mkdir -p logs uploads

ENV NODE_ENV=production
EXPOSE 5000

CMD ["npm", "start"]

