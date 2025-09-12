import Layout from "./Layout.jsx";

import Admin from "./Admin";

import Index from "./Index";

import Contributor from "./Contributor";

import Headlines from "./Headlines";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Admin: Admin,
    
    Index: Index,
    
    Contributor: Contributor,
    
    Headlines: Headlines,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Admin />} />
                
                
                <Route path="/Admin" element={<Admin />} />
                
                <Route path="/Index" element={<Index />} />
                
                <Route path="/Contributor" element={<Contributor />} />
                
                <Route path="/Headlines" element={<Headlines />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}