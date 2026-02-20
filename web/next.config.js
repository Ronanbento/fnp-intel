/** @type {import('next').NextConfig} */
const nextConfig = {
    // Removido output:'export' — rotas dinâmicas (/proposicao/[id], /parlamentar/[id])
    // requerem server-side rendering. Deploy via Firebase Hosting + Cloud Run / Vercel.
    images: {
        unoptimized: true
    }
};

module.exports = nextConfig;
