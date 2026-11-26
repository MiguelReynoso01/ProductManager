import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './components/RequireAuth.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';

export default function App() {
    return (
        <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequireAuth />}>
                <Route path="/products" element={<ProductsPage />} />
            </Route>
            <Route path="/" element={<Navigate to="/products" replace />} />
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );
}
