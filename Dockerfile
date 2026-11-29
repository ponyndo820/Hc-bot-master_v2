FROM node:lts-bookworm

WORKDIR /app

RUN apt-get update && \
  apt-get upgrade -y && \
  apt-get install -y git ruby ffmpeg imagemagick python3 python3-venv && \
  rm -rf /var/lib/apt/lists/*

ARG YTDLP_REFRESH=1
RUN python3 -m venv /opt/yt && \
  /opt/yt/bin/pip install --no-cache-dir -U "yt-dlp[default]" && \
  /opt/yt/bin/yt-dlp --version

ENV YTDLP_PATH=/opt/yt/bin/yt-dlp
ENV YOUTUBE_DL_SKIP_DOWNLOAD=true
ENV SESSION_DIR=database/sessions

COPY package.json .

RUN npm install --legacy-peer-deps

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
