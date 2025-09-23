#!/bin/bash

# デプロイスクリプト - イマジナリーフレンズと一緒に走ろう
# 使用方法: ./deploy.sh [api|web|all]

set -e

# 色付きログ関数
log_info() {
    echo -e "\033[32m[INFO]\033[0m $1"
}

log_error() {
    echo -e "\033[31m[ERROR]\033[0m $1"
}

log_warn() {
    echo -e "\033[33m[WARN]\033[0m $1"
}

# 環境変数チェック
if [ -z "$GCP_PROJECT_ID" ]; then
    log_error "GCP_PROJECT_ID が設定されていません"
    echo "export GCP_PROJECT_ID=your-project-id を実行してください"
    exit 1
fi

# デプロイ対象の決定
DEPLOY_TARGET=${1:-all}

log_info "デプロイ開始: $DEPLOY_TARGET"
log_info "プロジェクトID: $GCP_PROJECT_ID"

# API デプロイ関数
deploy_api() {
    log_info "API デプロイ開始..."
    
    cd api
    
    # 環境変数ファイルの存在確認
    if [ ! -f ".env" ]; then
        log_warn ".env ファイルが見つかりません。env.example をコピーして設定してください"
        cp env.example .env
        log_error "API デプロイをスキップします。.env ファイルを設定してから再実行してください"
        cd ..
        return 1
    fi
    
    # Docker イメージビルド
    log_info "Docker イメージをビルド中..."
    gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/runner-api .
    
    # Cloud Run デプロイ
    log_info "Cloud Run にデプロイ中..."
    gcloud run deploy runner-api \
        --image gcr.io/$GCP_PROJECT_ID/runner-api \
        --region=asia-northeast1 \
        --allow-unauthenticated \
        --port=3001 \
        --memory=512Mi \
        --cpu=1 \
        --max-instances=10 \
        --set-env-vars="NODE_ENV=production"
    
    # デプロイURL取得
    API_URL=$(gcloud run services describe runner-api --region=asia-northeast1 --format="value(status.url)")
    log_info "API デプロイ完了: $API_URL"
    
    cd ..
}

# Web デプロイ関数
deploy_web() {
    log_info "Web デプロイ開始..."
    
    cd runner-app
    
    # 環境変数ファイルの存在確認
    if [ ! -f ".env.local" ]; then
        log_warn ".env.local ファイルが見つかりません。env.example をコピーして設定してください"
        cp env.example .env.local
        log_error "Web デプロイをスキップします。.env.local ファイルを設定してから再実行してください"
        cd ..
        return 1
    fi
    
    # Docker イメージビルド
    log_info "Docker イメージをビルド中..."
    gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/runner-web .
    
    # Cloud Run デプロイ
    log_info "Cloud Run にデプロイ中..."
    gcloud run deploy runner-web \
        --image gcr.io/$GCP_PROJECT_ID/runner-web \
        --region=asia-northeast1 \
        --allow-unauthenticated \
        --port=3000 \
        --memory=512Mi \
        --cpu=1 \
        --max-instances=10 \
        --set-env-vars="NODE_ENV=production"
    
    # デプロイURL取得
    WEB_URL=$(gcloud run services describe runner-web --region=asia-northeast1 --format="value(status.url)")
    log_info "Web デプロイ完了: $WEB_URL"
    
    cd ..
}

# ヘルスチェック関数
health_check() {
    local service_name=$1
    local url=$2
    local max_attempts=30
    local attempt=1
    
    log_info "$service_name のヘルスチェック開始..."
    
    while [ $attempt -le $max_attempts ]; do
        if curl -f -s "$url" > /dev/null 2>&1; then
            log_info "$service_name ヘルスチェック成功: $url"
            return 0
        fi
        
        log_warn "ヘルスチェック試行 $attempt/$max_attempts 失敗"
        sleep 10
        ((attempt++))
    done
    
    log_error "$service_name ヘルスチェック失敗"
    return 1
}

# メイン処理
case $DEPLOY_TARGET in
    "api")
        deploy_api
        ;;
    "web")
        deploy_web
        ;;
    "all")
        deploy_api
        deploy_web
        
        # ヘルスチェック
        API_URL=$(gcloud run services describe runner-api --region=asia-northeast1 --format="value(status.url)")
        WEB_URL=$(gcloud run services describe runner-web --region=asia-northeast1 --format="value(status.url)")
        
        health_check "API" "$API_URL/healthz"
        health_check "Web" "$WEB_URL"
        
        log_info "デプロイ完了！"
        log_info "API URL: $API_URL"
        log_info "Web URL: $WEB_URL"
        ;;
    *)
        log_error "無効なデプロイ対象: $DEPLOY_TARGET"
        echo "使用方法: $0 [api|web|all]"
        exit 1
        ;;
esac

