FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Optional: your own Valhalla server. Vite bakes env vars into the build at compile time.
ARG VITE_VALHALLA_URL
ENV VITE_VALHALLA_URL=$VITE_VALHALLA_URL
RUN npm run build
EXPOSE 5173
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
