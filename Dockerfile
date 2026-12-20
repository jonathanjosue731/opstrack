FROM node:24-alpine
WORKDIR /app
RUN mkdir data && chown node:node data
COPY server.ts index.html package.json ./
USER node
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["node","server.ts"]
