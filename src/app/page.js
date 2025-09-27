'use client';

import { useState, useEffect } from 'react';
import Image from "next/image";
import Link from "next/link";
import ImageWithFallback from '../components/ImageWithFallback';

export default function Home() {
  const [familyData, setFamilyData] = useState([]);

  useEffect(() => {
    // Load family data from JSON
    fetch('/data.json')
      .then(res => res.json())
      .then(data => setFamilyData(data))
      .catch(err => console.error('Error loading family data:', err));
  }, []);



  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="navbar fixed top-0 left-0 right-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <h1 className="text-2xl font-bold text-white">ครอบครัวเรา</h1>
            <div className="hidden md:flex space-x-6">
              <Link href="/" className="text-white hover:text-red-400 transition-colors">
                หน้าหลัก
              </Link>
              <Link href="/phone" className="text-white hover:text-red-400 transition-colors">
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
          {weeklyAnnouncement && (
            <div className="relative mb-12">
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
                        <span className="text-2xl">📢</span>
                      </div>
                      <div>
                        <h2 className="text-3xl font-bold text-white mb-1">ประกาศสัปดาห์นี้</h2>
                        <div className="w-16 h-1 bg-gradient-to-r from-red-500 to-orange-500 rounded-full mx-auto"></div>
                      </div>
                    </div>
                    
                    <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
                      <div className="text-white leading-relaxed">
                        <div className="whitespace-pre-line text-lg font-medium">
                          {weeklyAnnouncement}
                        </div>
                      </div>
                    </div>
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

          {/* Family Members Table */}
          <div className="mb-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-white mb-4">สมาชิกครอบครัว</h2>
            </div>
            
            <div className="family-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800">
                    <tr>
                      <th className="px-6 py-4 text-center text-white font-semibold">ลำดับ</th>
                      <th className="px-6 py-4 text-left text-white font-semibold">รูปภาพ</th>
                      <th className="px-6 py-4 text-left text-white font-semibold">ชื่อ</th>
                      <th className="px-6 py-4 text-left text-white font-semibold">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {familyData.map((member, index) => (
                      <tr 
                        key={member.id} 
                        className="border-t border-gray-700 hover:bg-gray-800 transition-colors animate-fade-in-up"
                        style={{
                          animationDelay: `${index * 100}ms`
                        }}
                      >
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center w-8 h-8 bg-red-600 text-white font-bold rounded-full text-sm">
                            {index + 1}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <div className="relative">
                              <ImageWithFallback
                                src={member.avatar}
                                alt={member.name}
                                width={50}
                                height={50}
                                className="rounded-full"
                              />
                              <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-900 flex items-center justify-center">
                                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-white font-medium text-lg">{member.name}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-600 text-white">
                            ออนไลน์
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
