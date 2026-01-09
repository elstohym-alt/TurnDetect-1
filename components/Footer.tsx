import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-gray-200 mt-12 py-8 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-sm text-gray-500">
          &copy; {new Date().getFullYear()} SDS Inc. جميع الحقوق محفوظة.
        </div>
        <div className="flex gap-6 text-sm text-gray-500">
          <a href="#" className="hover:text-brand-600">سياسة الخصوصية</a>
          <a href="#" className="hover:text-brand-600">شروط الاستخدام</a>
          <a href="#" className="hover:text-brand-600">الدعم الفني</a>
        </div>
      </div>
    </footer>
  );
};