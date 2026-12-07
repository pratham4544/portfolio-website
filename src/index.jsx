import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Link as RouterLink } from 'react-router-dom';
import { forwardRef } from 'react';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import './index.css';
import App from './App';
import { portfolioTheme } from './theme';

const RouterLinkAdapter = forwardRef(function RouterLinkAdapter({ href, to, ...props }, ref) {
  if (typeof href === 'string' && /^https?:\/\//i.test(href)) {
    return <a ref={ref} href={href} {...props} />;
  }
  return <RouterLink ref={ref} to={to || href || '/'} {...props} />;
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Theme theme={portfolioTheme} mode="light">
      <BrowserRouter>
        <LinkProvider component={RouterLinkAdapter}>
          <App />
        </LinkProvider>
      </BrowserRouter>
    </Theme>
  </React.StrictMode>
);
