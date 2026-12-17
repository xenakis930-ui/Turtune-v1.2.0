# Turtune API — backend Node para la app Android
FROM node:20-alpine

# yt-dlp (binario Linux estático) + ffmpeg (opcional, para convertir opus→m4a si se quiere)
# Versión fijada y verificada contra SHA2-256SUMS oficial: igual que tools/yt-dlp.version.json
ARG YTDLP_VERSION=2026.12.12
ARG YTDLP_SHA256=64dc23fcd1838b1c085d20b4e60c63add7d8847f93348f58f28dc91ddf9a07cf
RUN apk add --no-cache python3 py3-pip ffmpeg curl ca-certificates \
  && curl -fsSL -o /usr/local/bin/yt-dlp "https://github.com/yt-dlp/yt-dlp/releases/download/${YTDLP_VERSION}/yt-dlp" \
  && echo "${YTDLP_SHA256}  /usr/local/bin/yt-dlp" | sha256sum -c - \
  && chmod +x /usr/local/bin/yt-dlp

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .

ENV PORT=8787 HOST=0.0.0.0 TURTUNE_DATA_DIR=/data
VOLUME ["/data"]
EXPOSE 8787

# No correr como root
USER node
CMD ["node", "src/index.js"]
