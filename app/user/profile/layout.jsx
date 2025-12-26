// app/user/profile/layout.jsx - SEO noindex for profile page
export const metadata = {
    title: 'My Profile',
    robots: {
        index: false,
        follow: false,
    },
};

export default function ProfileLayout({ children }) {
    return children;
}
