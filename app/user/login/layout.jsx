// app/user/login/layout.jsx - SEO noindex for login page
export const metadata = {
    title: 'Login',
    robots: {
        index: false,
        follow: false,
    },
};

export default function LoginLayout({ children }) {
    return children;
}
