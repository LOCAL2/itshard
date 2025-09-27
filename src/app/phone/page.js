'use client';

import { useState, useEffect } from 'react';
import Image from "next/image";
import Link from "next/link";
import ImageWithFallback from '../../components/ImageWithFallback';

export default function PhonePage() {
  const [familyData, setFamilyData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');

  useEffect(() => {
    // Load family data from JSON
    fetch('/data.json')
      .then(res => res.json())
      .then(data => setFamilyData(data))
      .catch(err => console.error('Error loading family data:', err));
  }, []);


  const filteredData = familyData.filter(member =>
    member.name.toLowerCase().includes(searchTerm.toLowerCase())
  );


  const handleCopyPhone = async (phone, name) => {
    try {
      await navigator.clipboard.writeText(phone);
      setNotificationMessage(`คัดลอกเบอร์ ${name} เรียบร้อยแล้ว!`);
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    } catch (err) {
      setNotificationMessage('ไม่สามารถคัดลอกได้');
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="navbar fixed top-0 left-0 right-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <h1 className="text-2xl font-bold text-white">Star 2.0</h1>
            <div className="hidden md:flex space-x-6">
              <Link href="/" className="text-white hover:text-red-400 transition-colors">
                หน้าหลัก
              </Link>
              <Link href="/phone" className="text-red-400 font-semibold">
                เบอร์โทรศัพท์
              </Link>
              <Link href="/delivery" className="text-white hover:text-red-400 transition-colors">
                ส่งของ-เงิน
              </Link>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/login" className="btn-secondary">
              เข้าสู่ระบบ
            </Link>
            <Link href="/manager" className="btn-primary">
              จัดการหลังบ้าน
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-24 px-6 pb-12">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-white mb-4">
              Star 2.0
            </h1>
            <p className="text-xl text-gray-300">
              เบอร์โทรศัพท์สมาชิกครอบครัว
            </p>
          </div>

          {/* Search Bar */}
          <div className="max-w-md mx-auto mb-8">
            <div className="relative">
              <input
                type="text"
                placeholder="ค้นหาชื่อ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 pl-10 bg-gray-800 border-2 border-red-500 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-red-400"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Phone Directory Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredData.map((member) => (
              <div key={member.id} className="family-card p-6 text-center">
                <div className="mb-4">
                  <ImageWithFallback
                    src={member.avatar}
                    alt={member.name}
                    width={100}
                    height={100}
                    className="rounded-full mx-auto"
                  />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  {member.name}
                </h3>
                <p className="text-gray-400 text-sm mb-4">
                  ID: {member.id}
                </p>
                <div className="space-y-3">
                  <div className="bg-gray-800 p-3 rounded-lg">
                    <p className="text-sm text-gray-400 mb-1">เบอร์โทรศัพท์</p>
                    <p className="text-lg font-mono text-red-400">
                      {member.phone}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopyPhone(member.phone, member.name)}
                    className="w-full btn-primary text-sm py-2 cursor-pointer"
                  >
                    📋 คัดลอก
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredData.length === 0 && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-2xl font-semibold text-white mb-2">
                ไม่พบข้อมูล
              </h3>
              <p className="text-gray-400">
                ลองค้นหาด้วยชื่ออื่น
              </p>
            </div>
          )}

          {/* Copy All Numbers Section */}
          {filteredData.length > 0 && (
            <div className="mt-16 text-center">
              <div className="family-card p-8 max-w-2xl mx-auto">
                <h3 className="text-2xl font-bold text-white mb-4">คัดลอกเบอร์โทรทั้งหมด</h3>
                <p className="text-gray-300 mb-6">กดปุ่มด้านล่างเพื่อคัดลอกเบอร์โทรศัพท์ทั้งหมด</p>
                <button
                  onClick={() => {
                    const allPhones = familyData.map(member => `${member.name}: ${member.phone}`).join('\n');
                    handleCopyPhone(allPhones, 'เบอร์ทั้งหมด');
                  }}
                  className="btn-primary text-lg px-8 py-3"
                >
                  คัดลอกเบอร์ทั้งหมด
                </button>
              </div>
            </div>
          )}
        </div>
      </main>


      {/* Notification */}
      {showNotification && (
        <div className="fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-fade-in-up">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            {notificationMessage}
          </div>
        </div>
      )}
    </div>
  );
}
