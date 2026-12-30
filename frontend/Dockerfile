# CampusCycle dashboard. Build from the project root:
#   docker build -t campuscycle-web --build-arg VITE_API_URL=http://localhost:8000 ./frontend

# Step 1: build the website
FROM node:22-alpine AS build
WORKDIR /site
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Vite writes this address into the files, so it is needed while building.
ARG VITE_API_URL=http://localhost:8000
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Step 2: serve only the finished files
FROM nginx:alpine
COPY --from=build /site/dist /usr/share/nginx/html
EXPOSE 80
