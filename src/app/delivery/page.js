'use client';

import { useState, useEffect } from 'react';
import Image from "next/image";
import Link from "next/link";
import ImageWithFallback from '../../components/ImageWithFallback';

export default function DeliveryPage() {
  const [familyData, setFamilyData] = useState([]);
  const [deliveryStatus, setDeliveryStatus] = useState({});
  const [weeklyItems, setWeeklyItems] = useState([]);
  const [currentAnnouncement, setCurrentAnnouncement] = useState(null);

  useEffect(() => {
    // Load family data from JSON
    fetch('/data.json')
      .then(res => res.json())
      .then(data => setFamilyData(data))
      .catch(err => console.error('Error loading family data:', err));

    // Load delivery status (this would come from Supabase in real implementation)
    const mockStatus = {};
    familyData.forEach(member => {
      mockStatus[member.id] = {
        status: 'not-sent', // 'not-sent', 'pending', 'completed'
        items: [],
        amount: 0,
        lastUpdated: new Date().toISOString()
      };
    });
    setDeliveryStatus(mockStatus);

    // Load current announcement from database
    const loadCurrentAnnouncement = async () => {
      try {
        const response = await fetch('/api/announcements');
        
        if (response.ok) {
          const result = await response.json();
          
          if (result.data) {
            const announcement = result.data;
            setCurrentAnnouncement(announcement);
            
            // Transform weekly_items data to match frontend expectations
            if (announcement.weekly_items && announcement.weekly_items.length > 0) {
              const items = announcement.weekly_items.map(wi => ({
                id: wi.items.id,
                name: wi.items.name,
                image: wi.items.image_path ? wi.items.image_path.replace('.jpg', '.png') : '/items/rice.png',
                amount: wi.quantity,
                quantity: wi.quantity
              }));
              setWeeklyItems(items);
            } else {
              setWeeklyItems([]);
            }
          }
        } else if (response.status === 503) {
          console.log('Database not configured. Please set up Supabase environment variables.');
        }
      } catch (error) {
        console.error('Error loading announcement:', error);
      }
    };

    loadCurrentAnnouncement();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'status-completed';
      case 'pending': return 'status-pending';
      case 'not-sent': return 'status-not-sent';
      default: return 'status-not-sent';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed': return 'ส่งแล้ว';
      case 'pending': return 'รอส่ง';
      case 'not-sent': return 'ยังไม่ส่ง';
      default: return 'ยังไม่ส่ง';
    }
  };


  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="navbar fixed top-0 left-0 right-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <h1 className="text-2xl font-bold text-white">ส่งของ-เงิน</h1>
            <div className="hidden md:flex space-x-6">
              <Link href="/" className="text-white hover:text-red-400 transition-colors">
                หน้าหลัก
              </Link>
              <Link href="/phone" className="text-white hover:text-red-400 transition-colors">
                เบอร์โทรศัพท์
              </Link>
              <Link href="/delivery" className="text-red-400 font-semibold">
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
              📦 ส่งของ-เงิน
            </h1>
            <p className="text-xl text-gray-300">
              ระบบติดตามการส่งของและเงิน
            </p>
          </div>

          {/* Weekly Items Announcement */}
          {currentAnnouncement && weeklyItems.length > 0 && (
            <div className="relative mb-8">
              {/* Main Announcement Card */}
              <div className="relative overflow-hidden rounded-3xl shadow-2xl border border-gray-200/20">
                {/* Background with gradient and pattern */}
                <div 
                  className="absolute inset-0"
                  style={{
                    background: 'linear-gradient(135deg, #1e293b 0%, #334155 50%, #475569 100%)',
                  }}
                ></div>
                
                {/* Subtle pattern overlay */}
                <div 
                  className="absolute inset-0 opacity-5"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                  }}
                ></div>

                {/* Content */}
                <div className="relative z-10 p-8">
                  {/* Header */}
                  <div className="text-center mb-8">
                    <div className="flex items-center justify-center space-x-4 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
                        <span className="text-2xl">📦</span>
                      </div>
                      <div>
                        <h2 className="text-3xl font-bold text-white mb-1">รายการส่งของสัปดาห์นี้</h2>
                        <div className="w-16 h-1 bg-gradient-to-r from-red-500 to-orange-500 rounded-full mx-auto"></div>
                      </div>
                    </div>
                    
                    <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10 mb-6">
                      <p className="text-lg text-white font-medium leading-relaxed mb-3">
                        {currentAnnouncement.message}
                      </p>
                      <div className="flex items-center justify-center space-x-2 text-white/80">
                        <span className="text-sm">📅</span>
                        <span className="text-sm">
                          วันที่: {new Date(currentAnnouncement.startDate).toLocaleDateString('th-TH')} - {new Date(currentAnnouncement.endDate).toLocaleDateString('th-TH')}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Items Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {weeklyItems.map((item, index) => (
                      <div 
                        key={index} 
                        className="bg-white/10 backdrop-blur-sm p-6 rounded-2xl text-center border border-white/20 hover:bg-white/15 transition-all duration-200 group"
                      >
                        <div className="relative mx-auto mb-4 w-16 h-16">
                          <ImageWithFallback
                            src={item.image}
                            alt={item.name}
                            width={64}
                            height={64}
                            className="mx-auto rounded-xl shadow-lg group-hover:scale-105 transition-transform duration-200"
                          />
                        </div>
                        <p className="font-semibold text-white text-lg mb-1">
                          {item.name === 'money' ? 'เงิน' : item.name === 'black_money' ? 'เงินแดง' : item.name}
                        </p>
                        <p className="text-white/70 text-sm">จำนวน: {item.quantity}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom accent */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500"></div>
              </div>

              {/* Floating elements for visual appeal */}
              <div className="absolute -top-4 -right-4 w-8 h-8 bg-red-500/20 rounded-full blur-sm"></div>
              <div className="absolute -bottom-2 -left-6 w-12 h-12 bg-orange-500/10 rounded-full blur-md"></div>
            </div>
          )}

          {/* Delivery Status Table */}
          <div className="relative overflow-hidden rounded-3xl shadow-2xl border border-gray-200/20 mb-8">
            {/* Background */}
            <div 
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(135deg, #1e293b 0%, #334155 50%, #475569 100%)',
              }}
            ></div>
            
            {/* Content */}
            <div className="relative z-10">
              <div className="p-6 border-b border-white/10">
                <h3 className="text-2xl font-bold text-white flex items-center">
                  <span className="mr-3">📊</span>
                  สถานะการส่งของ
                </h3>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-6 py-4 text-left text-white font-semibold">สมาชิก</th>
                      <th className="px-6 py-4 text-left text-white font-semibold">สถานะ</th>
                      <th className="px-6 py-4 text-left text-white font-semibold">รายการ</th>
                      <th className="px-6 py-4 text-left text-white font-semibold">จำนวนเงิน</th>
                      <th className="px-6 py-4 text-left text-white font-semibold">อัพเดทล่าสุด</th>
                    </tr>
                  </thead>
                  <tbody>
                    {familyData.map((member, index) => {
                      const status = deliveryStatus[member.id] || { status: 'not-sent', items: [], amount: 0, lastUpdated: '' };
                      return (
                        <tr 
                          key={member.id} 
                          className="border-t border-white/10 hover:bg-white/5 transition-all duration-200"
                          style={{
                            animationDelay: `${index * 100}ms`
                          }}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="relative">
                                <ImageWithFallback
                                  src={member.avatar}
                                  alt={member.name}
                                  width={48}
                                  height={48}
                                  className="rounded-full border-2 border-white/20"
                                />
                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-900 flex items-center justify-center">
                                  <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                                </div>
                              </div>
                              <div>
                                <p className="text-white font-medium text-lg">{member.name}</p>
                                <p className="text-white/60 text-sm">ID: {member.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(status.status)}`}>
                              {getStatusText(status.status)}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-2">
                              {status.items.length > 0 ? (
                                status.items.map((item, index) => (
                                  <span key={index} className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg">
                                    {item}
                                  </span>
                                ))
                              ) : (
                                <span className="text-white/40 text-sm">-</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-green-400 font-mono text-lg font-bold">
                              {status.amount > 0 ? `฿${status.amount.toLocaleString()}` : '-'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-white/60 text-sm">
                              {status.lastUpdated ? new Date(status.lastUpdated).toLocaleDateString('th-TH') : '-'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* ยังไม่ส่ง */}
            <div className="relative overflow-hidden rounded-2xl shadow-xl border border-red-200/20 group hover:scale-105 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500/20 to-red-600/20"></div>
              <div className="relative z-10 p-6 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <span className="text-2xl">⏳</span>
                </div>
                <h3 className="text-3xl font-bold text-white mb-2">
                  {Object.values(deliveryStatus).filter(s => s.status === 'not-sent').length}
                </h3>
                <p className="text-white/80 font-medium">ยังไม่ส่ง</p>
              </div>
            </div>

            {/* รอส่ง */}
            <div className="relative overflow-hidden rounded-2xl shadow-xl border border-yellow-200/20 group hover:scale-105 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/20 to-orange-500/20"></div>
              <div className="relative z-10 p-6 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <span className="text-2xl">⏰</span>
                </div>
                <h3 className="text-3xl font-bold text-white mb-2">
                  {Object.values(deliveryStatus).filter(s => s.status === 'pending').length}
                </h3>
                <p className="text-white/80 font-medium">รอส่ง</p>
              </div>
            </div>

            {/* ส่งแล้ว */}
            <div className="relative overflow-hidden rounded-2xl shadow-xl border border-green-200/20 group hover:scale-105 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-emerald-500/20"></div>
              <div className="relative z-10 p-6 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <span className="text-2xl">✅</span>
                </div>
                <h3 className="text-3xl font-bold text-white mb-2">
                  {Object.values(deliveryStatus).filter(s => s.status === 'completed').length}
                </h3>
                <p className="text-white/80 font-medium">ส่งแล้ว</p>
              </div>
            </div>

            {/* ยอดรวม */}
            <div className="relative overflow-hidden rounded-2xl shadow-xl border border-blue-200/20 group hover:scale-105 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-indigo-500/20"></div>
              <div className="relative z-10 p-6 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <span className="text-2xl">💰</span>
                </div>
                <h3 className="text-3xl font-bold text-white mb-2">
                  ฿{Object.values(deliveryStatus).reduce((sum, s) => sum + s.amount, 0).toLocaleString()}
                </h3>
                <p className="text-white/80 font-medium">ยอดรวม</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
