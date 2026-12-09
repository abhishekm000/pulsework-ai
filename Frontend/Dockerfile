# -----------------------------------------
# STAGE 1: BUILD REACT APPLICATION
# -----------------------------------------

FROM node:24-alpine AS builder

WORKDIR /app

# Copy dependency files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy frontend source
COPY . .

# Build production application
RUN npm run build


# -----------------------------------------
# STAGE 2: PRODUCTION NGINX SERVER
# -----------------------------------------

FROM nginx:alpine AS production

# Remove default Nginx configuration
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy React production build
COPY --from=builder /app/dist /usr/share/nginx/html

# Configure permissions for non-root Nginx user
RUN chown -R nginx:nginx /usr/share/nginx/html \
    && touch /tmp/nginx.pid \
    && chown nginx:nginx /tmp/nginx.pid

# Run Nginx as non-root user
USER nginx

# Expose application port
EXPOSE 8080

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
