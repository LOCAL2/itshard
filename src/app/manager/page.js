'use client';

import { useState, useEffect, useMemo, useCallback, useLayoutEffect } from 'react';
import Image from "next/image";
import Link from "next/link";
import ImageWithFallback from '../../components/ImageWithFallback';

export default function ManagerPage() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [familyData, setFamilyData] = useState([]);
  const [weeklyItems, setWeeklyItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [announcement, setAnnouncement] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [pin, setPin] = useState('');
  const [itemSearchTerm, setItemSearchTerm] = useState('');
  const [itemQuantities, setItemQuantities] = useState({});
  const [currentAnnouncement, setCurrentAnnouncement] = useState(null);
  const [isEditingAnnouncement, setIsEditingAnnouncement] = useState(false);
  const [announcementInput, setAnnouncementInput] = useState('');
  const [newAnnouncementInput, setNewAnnouncementInput] = useState('');

  // PIN for manager authorization
  const MANAGER_PIN = '1234';

  useEffect(() => {
    // Load family data
    fetch('/data.json')
      .then(res => res.json())
      .then(data => setFamilyData(data))
      .catch(err => console.error('Error loading family data:', err));

    // Load items from public/items directory
    loadItems();

    // Load current announcement
    loadCurrentAnnouncement();

    // Session checking is now handled in useLayoutEffect
  }, []);

  // Check session immediately on mount
  useLayoutEffect(() => {
    const checkSession = () => {
      const savedSession = localStorage.getItem('manager_session');
      if (savedSession) {
        try {
          const sessionData = JSON.parse(savedSession);
          const now = new Date().getTime();
          
          // Check if session is still valid (24 hours)
          if (now - sessionData.timestamp < 24 * 60 * 60 * 1000) {
            setIsAuthorized(true);
          } else {
            // Session expired, remove it
            localStorage.removeItem('manager_session');
          }
        } catch (error) {
          // Invalid session data, remove it
          localStorage.removeItem('manager_session');
        }
      }
      setIsLoading(false);
    };

    checkSession();
  }, []);

  // Debounce effect for announcement input
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnnouncement(announcementInput);
    }, 300); // 300ms delay

    return () => clearTimeout(timer);
  }, [announcementInput]);

  // Debounce effect for new announcement input
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnnouncement(newAnnouncementInput);
    }, 300); // 300ms delay

    return () => clearTimeout(timer);
  }, [newAnnouncementInput]);

  const loadCurrentAnnouncement = async () => {
    try {
      const response = await fetch('/api/announcements');
      const { data, error } = await response.json();
      
      if (error) {
        console.error('Error loading announcement:', error);
      } else if (data) {
        setCurrentAnnouncement(data);
        setAnnouncement(data.message || '');
        setAnnouncementInput(data.message || '');
        setStartDate(data.start_date || new Date().toISOString().split('T')[0]);
        setEndDate(data.end_date || '');
        
        // Load selected items and quantities for editing
        if (data.weekly_items && data.weekly_items.length > 0) {
          const selectedItemIds = data.weekly_items.map(wi => wi.items.id);
          const quantities = {};
          data.weekly_items.forEach(wi => {
            quantities[wi.items.id] = wi.quantity;
          });
          
          setSelectedItems(selectedItemIds);
          setItemQuantities(quantities);
        }
      }
    } catch (error) {
      console.error('Error loading announcement:', error);
    }
  };

  const handleEditAnnouncement = () => {
    setIsEditingAnnouncement(true);
    setAnnouncementInput(announcement);
  };

  const handleSaveAnnouncement = async () => {
    try {
      const selectedItemsData = selectedItemsDisplay;

      const response = await fetch('/api/announcements', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: currentAnnouncement?.id || 1,
          message: announcementInput,
          startDate: startDate,
          endDate: endDate,
          items: selectedItemsData
        }),
      });

      const { data, error } = await response.json();
      
      if (error) {
        console.error('Error updating announcement:', error);
        alert('เกิดข้อผิดพลาดในการอัปเดตประกาศ: ' + error);
      } else {
        setCurrentAnnouncement(data);
        setAnnouncement(announcementInput);
        setIsEditingAnnouncement(false);
        alert('อัปเดตประกาศเรียบร้อยแล้ว');
      }
    } catch (error) {
      console.error('Error updating announcement:', error);
      alert('เกิดข้อผิดพลาดในการอัปเดตประกาศ: ' + error.message);
    }
  };

  const handleCancelEdit = () => {
    setIsEditingAnnouncement(false);
    if (currentAnnouncement) {
      setAnnouncement(currentAnnouncement.message || '');
      setAnnouncementInput(currentAnnouncement.message || '');
      setStartDate(currentAnnouncement.start_date || new Date().toISOString().split('T')[0]);
      setEndDate(currentAnnouncement.end_date || '');
      
      // Reset selected items and quantities
      if (currentAnnouncement.weekly_items && currentAnnouncement.weekly_items.length > 0) {
        const selectedItemIds = currentAnnouncement.weekly_items.map(wi => wi.items.id);
        const quantities = {};
        currentAnnouncement.weekly_items.forEach(wi => {
          quantities[wi.items.id] = wi.quantity;
        });
        
        setSelectedItems(selectedItemIds);
        setItemQuantities(quantities);
      } else {
        setSelectedItems([]);
        setItemQuantities({});
      }
    }
  };

  const handleDeleteAnnouncement = async () => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบประกาศนี้?')) {
      return;
    }

    try {
      const response = await fetch(`/api/announcements?id=${currentAnnouncement?.id}`, {
        method: 'DELETE',
      });

      const { data, error } = await response.json();
      
      if (error) {
        console.error('Error deleting announcement:', error);
        alert('เกิดข้อผิดพลาดในการลบประกาศ');
      } else {
        setCurrentAnnouncement(null);
        setAnnouncement('');
        setStartDate(new Date().toISOString().split('T')[0]);
        setEndDate('');
        alert('ลบประกาศเรียบร้อยแล้ว');
      }
    } catch (error) {
      console.error('Error deleting announcement:', error);
      alert('เกิดข้อผิดพลาดในการลบประกาศ');
    }
  };

  const loadItems = async () => {
    // Load items from the items directory
    try {
      // In a real implementation, this would scan the public/items directory
      // For now, we'll use a comprehensive list of available items
      const items = [
        { id: 1, name: 'A', image: '/items/A.png', amount: 100 },
        { id: 2, name: 'aed', image: '/items/aed.png', amount: 50 },
        { id: 3, name: 'aed_EM', image: '/items/aed_EM.png', amount: 75 },
        { id: 4, name: 'aed_WZ', image: '/items/aed_WZ.png', amount: 80 },
        { id: 5, name: 'afkbox', image: '/items/afkbox.png', amount: 200 },
        { id: 6, name: 'afkbox_2', image: '/items/afkbox_2.png', amount: 200 },
        { id: 7, name: 'afkbox_3', image: '/items/afkbox_3.png', amount: 200 },
        { id: 8, name: 'afkocoin', image: '/items/afkocoin.png', amount: 150 },
        { id: 9, name: 'afkocoin_2', image: '/items/afkocoin_2.png', amount: 150 },
        { id: 10, name: 'afkocoin_3', image: '/items/afkocoin_3.png', amount: 150 },
        { id: 11, name: 'afkocoin_gold', image: '/items/afkocoin_gold.png', amount: 300 },
        { id: 12, name: 'Antishatter', image: '/items/Antishatter.png', amount: 80 },
        { id: 13, name: 'Armor_NFS', image: '/items/Armor_NFS.png', amount: 120 },
        { id: 14, name: 'bait', image: '/items/bait.png', amount: 30 },
        { id: 15, name: 'bandage', image: '/items/bandage.png', amount: 25 },
        { id: 16, name: 'bandage_NFS', image: '/items/bandage_NFS.png', amount: 35 },
        { id: 17, name: 'bank', image: '/items/bank.png', amount: 500 },
        { id: 18, name: 'Battery', image: '/items/Battery.png', amount: 40 },
        { id: 19, name: 'black_money', image: '/items/black_money.png', amount: 1000 },
        { id: 20, name: 'blow_bubbles', image: '/items/blow_bubbles.png', amount: 15 },
        { id: 21, name: 'Blueprintbat', image: '/items/Blueprintbat.png', amount: 200 },
        { id: 22, name: 'Blueprintbottle', image: '/items/Blueprintbottle.png', amount: 150 },
        { id: 23, name: 'Blueprintdagger', image: '/items/Blueprintdagger.png', amount: 300 },
        { id: 24, name: 'Blueprintgolfclub', image: '/items/Blueprintgolfclub.png', amount: 250 },
        { id: 25, name: 'Blueprintknife', image: '/items/Blueprintknife.png', amount: 200 },
        { id: 26, name: 'Blueprintknuckle', image: '/items/Blueprintknuckle.png', amount: 180 },
        { id: 27, name: 'Blueprintmachete', image: '/items/Blueprintmachete.png', amount: 400 },
        { id: 28, name: 'Blueprintpoolcue', image: '/items/Blueprintpoolcue.png', amount: 220 },
        { id: 29, name: 'Blueprintpoolcuesscrap', image: '/items/Blueprintpoolcuesscrap.png', amount: 100 },
        { id: 30, name: 'body_bag', image: '/items/body_bag.png', amount: 50 },
        { id: 31, name: 'busking', image: '/items/busking.png', amount: 20 },
        { id: 32, name: 'cabbage', image: '/items/cabbage.png', amount: 10 },
        { id: 33, name: 'cabbage_p', image: '/items/cabbage_p.png', amount: 15 },
        { id: 34, name: 'capa', image: '/items/capa.png', amount: 80 },
        { id: 35, name: 'capa_pack', image: '/items/capa_pack.png', amount: 200 },
        { id: 36, name: 'capb', image: '/items/capb.png', amount: 80 },
        { id: 37, name: 'capb_pack', image: '/items/capb_pack.png', amount: 200 },
        { id: 38, name: 'capc', image: '/items/capc.png', amount: 80 },
        { id: 39, name: 'capc_pack', image: '/items/capc_pack.png', amount: 200 },
        { id: 40, name: 'carrot', image: '/items/carrot.png', amount: 8 },
        { id: 41, name: 'carrot_p', image: '/items/carrot_p.png', amount: 12 },
        { id: 42, name: 'cement', image: '/items/cement.png', amount: 60 },
        { id: 43, name: 'cement_pack', image: '/items/cement_pack.png', amount: 150 },
        { id: 44, name: 'coconut', image: '/items/coconut.png', amount: 25 },
        { id: 45, name: 'coconut_p', image: '/items/coconut_p.png', amount: 35 },
        { id: 46, name: 'Coin_online', image: '/items/Coin_online.png', amount: 1 },
        { id: 47, name: 'copper', image: '/items/copper.png', amount: 40 },
        { id: 48, name: 'copper_pack', image: '/items/copper_pack.png', amount: 100 },
        { id: 49, name: 'crab', image: '/items/crab.png', amount: 45 },
        { id: 50, name: 'crab_p', image: '/items/crab_p.png', amount: 60 },
        { id: 51, name: 'crowbar', image: '/items/crowbar.png', amount: 120 },
        { id: 52, name: 'crowbarkit', image: '/items/crowbarkit.png', amount: 200 },
        { id: 53, name: 'diamond', image: '/items/diamond.png', amount: 500 },
        { id: 54, name: 'europium', image: '/items/europium.png', amount: 300 },
        { id: 55, name: 'exp', image: '/items/exp.png', amount: 5 },
        { id: 56, name: 'explore', image: '/items/explore.png', amount: 30 },
        { id: 57, name: 'fashion_card_login', image: '/items/fashion_card_login.png', amount: 100 },
        { id: 58, name: 'fishing', image: '/items/fishing.png', amount: 25 },
        { id: 59, name: 'fixkit', image: '/items/fixkit.png', amount: 80 },
        { id: 60, name: 'fixkit_EM', image: '/items/fixkit_EM.png', amount: 100 },
        { id: 61, name: 'food_big', image: '/items/food_big.png', amount: 50 },
        { id: 62, name: 'food_big_NFS', image: '/items/food_big_NFS.png', amount: 60 },
        { id: 63, name: 'food_small', image: '/items/food_small.png', amount: 20 },
        { id: 64, name: 'food_small_NFS', image: '/items/food_small_NFS.png', amount: 25 },
        { id: 65, name: 'Food-Chili', image: '/items/Food-Chili.png', amount: 35 },
        { id: 66, name: 'Food-Chili-[Pack]', image: '/items/Food-Chili-[Pack].png', amount: 80 },
        { id: 67, name: 'fortuneBlue', image: '/items/fortuneBlue.png', amount: 200 },
        { id: 68, name: 'fortuneGreen', image: '/items/fortuneGreen.png', amount: 150 },
        { id: 69, name: 'fruit_juice', image: '/items/fruit_juice.png', amount: 30 },
        { id: 70, name: 'gacha_events', image: '/items/gacha_events.png', amount: 100 },
        { id: 71, name: 'gacha_streamer', image: '/items/gacha_streamer.png', amount: 100 },
        { id: 72, name: 'Gacha-Car-[Porche]', image: '/items/Gacha-Car-[Porche].png', amount: 500 },
        { id: 73, name: 'Gang_Council', image: '/items/Gang_Council.png', amount: 1000 },
        { id: 74, name: 'Gang_Counsil', image: '/items/Gang_Counsil.png', amount: 1000 },
        { id: 75, name: 'Glasses', image: '/items/Glasses.png', amount: 60 },
        { id: 76, name: 'gold', image: '/items/gold.png', amount: 200 },
        { id: 77, name: 'gold_pack', image: '/items/gold_pack.png', amount: 500 },
        { id: 78, name: 'GPS_Jammer', image: '/items/GPS_Jammer.png', amount: 150 },
        { id: 79, name: 'gralic', image: '/items/gralic.png', amount: 12 },
        { id: 80, name: 'gralic_p', image: '/items/gralic_p.png', amount: 18 },
        { id: 81, name: 'hamburger', image: '/items/hamburger.png', amount: 40 },
        { id: 82, name: 'HeavyArmor', image: '/items/HeavyArmor.png', amount: 300 },
        { id: 83, name: 'HeavyArmor_EM', image: '/items/HeavyArmor_EM.png', amount: 350 },
        { id: 84, name: 'HeavyArmor_WZ', image: '/items/HeavyArmor_WZ.png', amount: 400 },
        { id: 85, name: 'helmet', image: '/items/helmet.png', amount: 100 },
        { id: 86, name: 'HEROIN', image: '/items/HEROIN.png', amount: 800 },
        { id: 87, name: 'hotdog', image: '/items/hotdog.png', amount: 35 },
        { id: 88, name: 'icecream_cone', image: '/items/icecream_cone.png', amount: 25 },
        { id: 89, name: 'icecream_waffle', image: '/items/icecream_waffle.png', amount: 30 },
        { id: 90, name: 'idcard', image: '/items/idcard.png', amount: 50 },
        { id: 91, name: 'in_gang', image: '/items/in_gang.png', amount: 200 },
        { id: 92, name: 'jade', image: '/items/jade.png', amount: 400 },
        { id: 93, name: 'Key', image: '/items/Key.png', amount: 80 },
        { id: 94, name: 'lifebuoy', image: '/items/lifebuoy.png', amount: 60 },
        { id: 95, name: 'lockpick', image: '/items/lockpick.png', amount: 100 },
        { id: 96, name: 'Mask', image: '/items/Mask.png', amount: 40 },
        { id: 97, name: 'medicine_bottle', image: '/items/medicine_bottle.png', amount: 120 },
        { id: 98, name: 'money', image: '/items/money.png', amount: 1 },
        { id: 99, name: 'mushroom', image: '/items/mushroom.png', amount: 20 },
        { id: 100, name: 'mushroom_p', image: '/items/mushroom_p.png', amount: 30 },
        { id: 101, name: 'N', image: '/items/N.png', amount: 100 },
        { id: 102, name: 'NZT', image: '/items/NZT.png', amount: 500 },
        { id: 103, name: 'O', image: '/items/O.png', amount: 100 },
        { id: 104, name: 'obsidian', image: '/items/obsidian.png', amount: 250 },
        { id: 105, name: 'Oil-Car', image: '/items/Oil-Car.png', amount: 80 },
        { id: 106, name: 'out_gang', image: '/items/out_gang.png', amount: 200 },
        { id: 107, name: 'OxygenTank', image: '/items/OxygenTank.png', amount: 150 },
        { id: 108, name: 'OxygenTank_EM', image: '/items/OxygenTank_EM.png', amount: 180 },
        { id: 109, name: 'Pack_VIP_1299', image: '/items/Pack_VIP_1299.png', amount: 1299 },
        { id: 110, name: 'Pack_VIP_499', image: '/items/Pack_VIP_499.png', amount: 499 },
        { id: 111, name: 'painkiller', image: '/items/painkiller.png', amount: 60 },
        { id: 112, name: 'painkiller_EM', image: '/items/painkiller_EM.png', amount: 80 },
        { id: 113, name: 'painkiller_WZ', image: '/items/painkiller_WZ.png', amount: 100 },
        { id: 114, name: 'Phone', image: '/items/Phone.png', amount: 200 },
        { id: 115, name: 'pizza', image: '/items/pizza.png', amount: 45 },
        { id: 116, name: 'Plier', image: '/items/Plier.png', amount: 90 },
        { id: 117, name: 'Plutonium', image: '/items/Plutonium.png', amount: 600 },
        { id: 118, name: 'Point_DailyLogin', image: '/items/Point_DailyLogin.png', amount: 10 },
        { id: 119, name: 'promethazine', image: '/items/promethazine.png', amount: 300 },
        { id: 120, name: 'Pumpkin', image: '/items/Pumpkin.png', amount: 80 },
        { id: 121, name: 'R', image: '/items/R.png', amount: 100 },
        { id: 122, name: 'radio', image: '/items/radio.png', amount: 120 },
        { id: 123, name: 'rainy_day', image: '/items/rainy_day.png', amount: 40 },
        { id: 124, name: 'raw_material', image: '/items/raw_material.png', amount: 50 },
        { id: 125, name: 're_surname', image: '/items/re_surname.png', amount: 1000 },
        { id: 126, name: 'redstone', image: '/items/redstone.png', amount: 150 },
        { id: 127, name: 'RedVibanium', image: '/items/RedVibanium.png', amount: 800 },
        { id: 128, name: 'rental_contract', image: '/items/rental_contract.png', amount: 200 },
        { id: 129, name: 'Reskin_Card', image: '/items/Reskin_Card.png', amount: 300 },
        { id: 130, name: 'reskin', image: '/items/reskin.png', amount: 250 },
        { id: 131, name: 'rice', image: '/items/rice.png', amount: 15 },
        { id: 132, name: 'rice_p', image: '/items/rice_p.png', amount: 25 },
        { id: 133, name: 'S', image: '/items/S.png', amount: 100 },
        { id: 134, name: 'CIVIC_box', image: '/items/300x300_CIVIC_box.png', amount: 300 }
      ];
      setWeeklyItems(items);
      console.log('Loaded items:', items);
    } catch (error) {
      console.error('Error loading items:', error);
    }
  };


  const handlePinSubmit = () => {
    if (pin === MANAGER_PIN) {
      setIsAuthorized(true);
      setPin('');
      
      // Save session to localStorage for 24 hours
      const sessionData = {
        timestamp: new Date().getTime(),
        authorized: true
      };
      localStorage.setItem('manager_session', JSON.stringify(sessionData));
    } else {
      alert('PIN ไม่ถูกต้อง');
      setPin('');
    }
  };

  const toggleItemSelection = (itemId) => {
    setSelectedItems(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
    
    // Initialize quantity to 1 when selecting an item
    if (!selectedItems.includes(itemId)) {
      setItemQuantities(prev => ({
        ...prev,
        [itemId]: 1
      }));
    } else {
      // Remove quantity when deselecting
      setItemQuantities(prev => {
        const newQuantities = { ...prev };
        delete newQuantities[itemId];
        return newQuantities;
      });
    }
  };

  const updateItemQuantity = (itemId, quantity) => {
    setItemQuantities(prev => ({
      ...prev,
      [itemId]: Math.max(1, parseInt(quantity) || 1)
    }));
  };

  const filteredItems = useMemo(() => 
    weeklyItems.filter(item =>
      item.name.toLowerCase().includes(itemSearchTerm.toLowerCase())
    ), [weeklyItems, itemSearchTerm]
  );

  // Remove useMemo for selectedItemsDisplay to improve responsiveness
  const selectedItemsDisplay = selectedItems.map(itemId => {
    const item = weeklyItems.find(i => i.id === itemId);
    return item ? { 
      ...item, 
      quantity: itemQuantities[itemId] || 1,
      amount: itemQuantities[itemId] || 1  // Add amount field for API compatibility
    } : null;
  }).filter(Boolean);

  const createWeeklyAnnouncement = async () => {
    if (selectedItems.length === 0 || !announcement || !startDate || !endDate) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    const selectedItemsData = selectedItemsDisplay;

    const announcementData = {
      message: announcement,
      items: selectedItemsData,
      startDate,
      endDate,
      createdAt: new Date().toISOString()
    };

    try {
      // Save to database via API
      const response = await fetch('/api/announcements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: announcement,
          startDate,
          endDate,
          items: selectedItemsData
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.error) {
          throw new Error(result.error);
        }
        console.log('Announcement saved to database:', result.data);
        alert('สร้างประกาศสัปดาห์เรียบร้อยแล้ว!');
      } else if (response.status === 503) {
        alert('ไม่สามารถสร้างประกาศได้: ฐานข้อมูลยังไม่ได้ตั้งค่า กรุณาติดต่อผู้ดูแลระบบ');
        return;
      } else {
        const result = await response.json();
        alert('เกิดข้อผิดพลาดในการสร้างประกาศ: ' + (result.error || 'Unknown error'));
        return;
      }
    } catch (error) {
      console.error('Error creating announcement:', error);
      alert('เกิดข้อผิดพลาดในการสร้างประกาศ: ' + error.message);
      return;
    }
    
    // Reset form
    setAnnouncement('');
    setSelectedItems([]);
    setItemQuantities({});
  };

  const updateUserStatus = (userId, status) => {
    // In real implementation, update in Supabase
    console.log(`Updating user ${userId} status to ${status}`);
    alert(`อัพเดทสถานะของ ${familyData.find(u => u.id === userId)?.name} เป็น ${status}`);
  };

  // Show loading screen while checking session
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="family-card p-8 max-w-md w-full mx-4 text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-red-500 mx-auto mb-4"></div>
          <h1 className="text-2xl font-bold text-white mb-2">กำลังโหลด...</h1>
          <p className="text-gray-300">กำลังตรวจสอบการเข้าสู่ระบบ</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="family-card p-8 max-w-md w-full mx-4 text-center">
          <h1 className="text-3xl font-bold text-white mb-6">🔐 เข้าสู่ระบบจัดการ</h1>
          <p className="text-gray-300 mb-6">
            กรุณากรอก PIN เพื่อเข้าถึงหน้าจัดการหลังบ้าน
          </p>
          <div className="mb-6">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="กรอก PIN"
              className="w-full p-3 bg-gray-800 border-2 border-red-500 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-red-400 text-center text-2xl tracking-widest"
              maxLength="4"
            />
          </div>
          <button
            onClick={handlePinSubmit}
            className="btn-primary w-full mb-4"
          >
            ยืนยัน PIN
          </button>
          <Link href="/" className="block mt-4 text-red-400 hover:text-red-300">
            ← กลับหน้าหลัก
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="navbar fixed top-0 left-0 right-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <h1 className="text-2xl font-bold text-white">จัดการหลังบ้าน</h1>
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
            <button
              onClick={() => {
                setIsAuthorized(false);
                localStorage.removeItem('manager_session');
              }}
              className="btn-secondary text-sm"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-24 px-6 pb-12">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-white mb-4">
              🛠️ จัดการหลังบ้าน
            </h1>
            <p className="text-xl text-gray-300">
              ระบบจัดการสมาชิกและประกาศสัปดาห์
            </p>
          </div>

          {/* Current Announcement Management */}
          {currentAnnouncement && (
            <div className="relative overflow-hidden rounded-3xl shadow-2xl border border-gray-200/20 mb-8">
              {/* Background */}
              <div 
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 50%, #475569 100%)',
                }}
              ></div>
              
              {/* Content */}
              <div className="relative z-10 p-8">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <span className="text-2xl">📢</span>
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-white mb-1">ประกาศปัจจุบัน</h2>
                      <div className="w-16 h-1 bg-gradient-to-r from-red-500 to-orange-500 rounded-full"></div>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={handleEditAnnouncement}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl text-white text-sm font-medium transition-all duration-200 border border-white/20 hover:border-white/30"
                    >
                      ✏️ แก้ไข
                    </button>
                    <button
                      onClick={handleDeleteAnnouncement}
                      className="px-4 py-2 bg-red-500/80 hover:bg-red-500 backdrop-blur-sm rounded-xl text-white text-sm font-medium transition-all duration-200 border border-red-400/50 hover:border-red-400"
                    >
                      🗑️ ลบ
                    </button>
                  </div>
                </div>
                
                {isEditingAnnouncement ? (
                  <div className="space-y-6">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                      <div className="mb-4">
                        <label className="block text-white mb-2 font-medium">ข้อความประกาศ</label>
                        <textarea
                          value={announcementInput}
                          onChange={(e) => setAnnouncementInput(e.target.value)}
                          className="w-full p-4 rounded-xl text-gray-800 text-lg bg-white/90 backdrop-blur-sm border-0 focus:ring-2 focus:ring-red-500/50 focus:outline-none resize-none"
                          rows={4}
                          placeholder="กรอกข้อความประกาศ..."
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-white mb-2 font-medium">วันที่เริ่ม</label>
                          <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full p-3 rounded-xl text-gray-800 bg-white/90 border-0 focus:ring-2 focus:ring-red-500/50 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-white mb-2 font-medium">วันที่สิ้นสุด</label>
                          <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full p-3 rounded-xl text-gray-800 bg-white/90 border-0 focus:ring-2 focus:ring-red-500/50 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                    
                    {/* Selected Items in Edit Mode */}
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="text-white font-semibold">📦 รายการที่เลือก ({selectedItems.length})</h4>
                        <button
                          onClick={() => {
                            // Scroll to item selection section
                            const itemSection = document.querySelector('.item-selection-section');
                            if (itemSection) {
                              itemSection.scrollIntoView({ behavior: 'smooth' });
                            }
                          }}
                          className="px-4 py-2 bg-blue-500/80 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-all duration-200"
                        >
                          ➕ เพิ่มรายการ
                        </button>
                      </div>
                      
                      {selectedItems.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-40 overflow-y-auto">
                          {selectedItemsDisplay.map((item, index) => (
                            <div key={index} className="flex items-center justify-between bg-white/5 rounded-xl p-3">
                              <div className="flex items-center space-x-3">
                                <ImageWithFallback
                                  src={item.image}
                                  alt={item.name}
                                  width={32}
                                  height={32}
                                  className="rounded-lg"
                                />
                                <span className="text-white font-medium">{item.name}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => {
                                    const newQuantities = { ...itemQuantities };
                                    if (newQuantities[item.id] > 1) {
                                      newQuantities[item.id] -= 1;
                                      setItemQuantities(newQuantities);
                                    }
                                  }}
                                  className="w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-sm font-bold"
                                >
                                  -
                                </button>
                                <span className="text-white font-bold min-w-[2rem] text-center">{item.quantity}</span>
                                <button
                                  onClick={() => {
                                    const newQuantities = { ...itemQuantities };
                                    newQuantities[item.id] = (newQuantities[item.id] || 1) + 1;
                                    setItemQuantities(newQuantities);
                                  }}
                                  className="w-6 h-6 bg-green-500 hover:bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold"
                                >
                                  +
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedItems(prev => prev.filter(id => id !== item.id));
                                    const newQuantities = { ...itemQuantities };
                                    delete newQuantities[item.id];
                                    setItemQuantities(newQuantities);
                                  }}
                                  className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center text-xs font-bold ml-2"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex justify-center space-x-4">
                      <button
                        onClick={handleSaveAnnouncement}
                        className="px-8 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                      >
                        💾 บันทึก
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="px-8 py-3 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                      >
                        ❌ ยกเลิก
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                    <div className="text-white leading-relaxed">
                      <div className="whitespace-pre-line text-lg font-medium mb-4">
                        {currentAnnouncement.message}
                      </div>
                      <div className="flex items-center space-x-4 text-white/80">
                        <span className="text-sm">📅 วันที่: {new Date(currentAnnouncement.start_date).toLocaleDateString('th-TH')} - {new Date(currentAnnouncement.end_date).toLocaleDateString('th-TH')}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom accent */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500"></div>
            </div>
          )}

          {/* Weekly Announcement Creation */}
          <div className="family-card p-8 mb-8">
            <h2 className="text-2xl font-bold text-white mb-6">📢 สร้างประกาศสัปดาห์ใหม่</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Announcement Form */}
              <div>
                <div className="mb-4">
                  <label className="block text-white mb-2">ข้อความประกาศ</label>
                  <textarea
                    value={newAnnouncementInput}
                    onChange={(e) => setNewAnnouncementInput(e.target.value)}
                    className="w-full p-3 bg-gray-800 border-2 border-red-500 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-red-400"
                    rows="4"
                    placeholder="กรอกข้อความประกาศสัปดาห์..."
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-white mb-2">วันที่เริ่ม</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full p-3 bg-gray-800 border-2 border-red-500 rounded-lg text-white focus:outline-none focus:border-red-400"
                    />
                  </div>
                  <div>
                    <label className="block text-white mb-2">วันที่สิ้นสุด</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full p-3 bg-gray-800 border-2 border-red-500 rounded-lg text-white focus:outline-none focus:border-red-400"
                    />
                  </div>
                </div>
              </div>

              {/* Item Selection */}
              <div className="item-selection-section">
                <label className="block text-white mb-4">เลือกรายการที่ต้องส่ง</label>
                
                {/* Search Bar */}
                <div className="mb-4">
                  <input
                    type="text"
                    placeholder="ค้นหารายการ..."
                    value={itemSearchTerm}
                    onChange={(e) => setItemSearchTerm(e.target.value)}
                    className="w-full p-2 bg-gray-800 border-2 border-red-500 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-red-400"
                  />
                </div>

                {/* Selected Items Summary */}
                {selectedItems.length > 0 && (
                  <div className="mb-4 p-3 bg-green-900 bg-opacity-30 rounded-lg">
                    <h4 className="text-white font-semibold mb-2">รายการที่เลือก ({selectedItems.length})</h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {selectedItemsDisplay.map(item => (
                          <div key={item.id} className="flex items-center justify-between bg-gray-800 p-2 rounded">
                            <div className="flex items-center space-x-2">
                              <ImageWithFallback
                                src={item.image}
                                alt={item.name}
                                width={24}
                                height={24}
                              />
                              <span className="text-white text-sm">
                                {item.name === 'money' ? 'เงิน' : item.name === 'black_money' ? 'เงินแดง' : item.name}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => updateItemQuantity(item.id, e.target.value)}
                                className="w-16 p-1 bg-gray-700 border border-gray-600 rounded text-white text-sm text-center"
                                onClick={(e) => e.stopPropagation()}
                              />
                              <button
                                onClick={() => removeItem(item.id)}
                                className="text-red-400 hover:text-red-300 text-sm"
                              >
                                ลบ
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Item Grid */}
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-h-80 overflow-y-auto custom-scrollbar">
                  {filteredItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => toggleItemSelection(item.id)}
                      className={`group relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-300 hover:scale-105 ${
                        selectedItems.includes(item.id)
                          ? 'border-red-500 bg-gradient-to-br from-red-900/40 to-red-800/20 shadow-lg shadow-red-500/20'
                          : 'border-gray-600 hover:border-red-400 bg-gray-800/50 hover:bg-gray-700/50'
                      }`}
                    >
                      {/* Selection Indicator */}
                      {selectedItems.includes(item.id) && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center shadow-lg">
                          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                      
                      {/* Item Image */}
                      <div className="flex justify-center mb-3">
                        <div className="relative">
                          <ImageWithFallback
                            src={item.image}
                            alt={item.name}
                            width={48}
                            height={48}
                            className="rounded-lg shadow-md group-hover:shadow-lg transition-shadow duration-300"
                          />
                          {/* Hover Overlay */}
                          <div className="absolute inset-0 bg-black/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        </div>
                      </div>
                      
                      {/* Item Name */}
                      <div className="text-center">
                        <p className="text-white text-xs font-medium leading-tight">
                          {item.name === 'money' ? 'เงิน' : item.name === 'black_money' ? 'เงินแดง' : item.name}
                        </p>
                      </div>
                      
                      {/* Hover Effect */}
                      <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={createWeeklyAnnouncement}
              className="btn-primary mt-6"
            >
              สร้างประกาศสัปดาห์
            </button>
          </div>

          {/* User Management */}
          <div className="family-card overflow-hidden">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-2xl font-bold text-white">👥 จัดการสมาชิก</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-4 text-left text-white font-semibold">สมาชิก</th>
                    <th className="px-6 py-4 text-left text-white font-semibold">สถานะปัจจุบัน</th>
                    <th className="px-6 py-4 text-left text-white font-semibold">จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {familyData.map((member) => (
                    <tr key={member.id} className="border-t border-gray-700 hover:bg-gray-800">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <ImageWithFallback
                            src={member.avatar}
                            alt={member.name}
                            width={40}
                            height={40}
                            className="rounded-full"
                          />
                          <div>
                            <p className="text-white font-medium">{member.name}</p>
                            <p className="text-gray-400 text-sm">ID: {member.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="status-pending px-3 py-1 rounded-full text-sm font-medium">
                          ยังไม่ส่ง
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => updateUserStatus(member.id, 'pending')}
                            className="btn-secondary text-xs px-3 py-1"
                          >
                            รอส่ง
                          </button>
                          <button
                            onClick={() => updateUserStatus(member.id, 'completed')}
                            className="btn-primary text-xs px-3 py-1"
                          >
                            ส่งแล้ว
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
