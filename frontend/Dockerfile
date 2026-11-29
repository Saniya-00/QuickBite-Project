FROM node:22-alpine AS build
WORKDIR /app
ARG VITE_API_GATEWAY_URL=http://localhost:8080
ARG VITE_ENABLE_MOCK_FALLBACK=false
ENV VITE_API_GATEWAY_URL=$VITE_API_GATEWAY_URL
ENV VITE_ENABLE_MOCK_FALLBACK=$VITE_ENABLE_MOCK_FALLBACK
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
