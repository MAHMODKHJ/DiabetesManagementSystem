import React, { useState } from 'react';
import Navbar from './Navbar';

interface LayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
}

const Layout: React.FC<LayoutProps> = ({ children, pageTitle }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="relative h-screen overflow-hidden bg-[#F8F7FC] dark:bg-[#18232C]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-28 top-20 h-[380px] w-[380px] rounded-full bg-[#F7C9DC]/35 blur-[90px]" />
        <div className="absolute right-[-120px] top-[-70px] h-[420px] w-[420px] rounded-full bg-[#BFE3F8]/40 blur-[100px]" />
        <div className="absolute bottom-[-180px] left-[42%] h-[390px] w-[390px] rounded-full bg-[#F9E7A8]/30 blur-[100px]" />
        <div className="absolute bottom-[-120px] right-[8%] h-[300px] w-[300px] rounded-full bg-[#DCCFF8]/35 blur-[90px]" />
      </div>

      <div className="relative z-10 flex h-full flex-col">
        <Navbar pageTitle={pageTitle} />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7 animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
