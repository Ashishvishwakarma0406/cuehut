// app/user/forgot-password/layout.jsx - SEO noindex for forgot password page
export const metadata = {
    title: 'Prompt',
    robots: {
        index: false,
        follow: false,
    },
};

export default function PromptLayout({ children }) {
    return children;
}
