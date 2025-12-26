// app/user/register/layout.jsx - SEO noindex for register page
export const metadata = {
    title: 'Sign Up',
    robots: {
        index: false,
        follow: false,
    },
};

export default function RegisterLayout({ children }) {
    return children;
}
