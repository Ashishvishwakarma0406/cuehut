// app/robots.js - SEO robots.txt configuration
export default function robots() {
    const baseUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';

    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: [
                '/api/',
                '/user/',
                '/myprompt/',
                '/create-prompt/',
            ],
        },
        sitemap: `${baseUrl}/sitemap.xml`,
    };
}
