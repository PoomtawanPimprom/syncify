FROM node:16 as builder
WORKDIR /app
COPY frontend ./
RUN yarn install
# Public URL of the backend API, e.g. --build-arg REACT_APP_API_URL=https://api.example.com
ARG REACT_APP_API_URL
ENV REACT_APP_API_URL=$REACT_APP_API_URL
RUN yarn build

FROM nginx:alpine
COPY frontend/nginx.conf /etc/nginx/nginx.conf
WORKDIR /usr/share/nginx/html
COPY --from=builder /app/build .