# Etapa 1: build do Vite. VITE_API_URL é embutida no bundle no momento do build.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:8080
ARG VITE_MOSTRAR_DEMO=true
ENV VITE_API_URL=$VITE_API_URL VITE_MOSTRAR_DEMO=$VITE_MOSTRAR_DEMO
RUN npm run build

# Etapa 2: arquivos estáticos servidos pelo nginx.
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
