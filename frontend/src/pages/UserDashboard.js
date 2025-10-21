import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { API, getAuthHeaders } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LogOut, Wallet, ShoppingCart, TrendingUp, FileText, DollarSign, Loader2, Upload, Trash2, Download } from 'lucide-react';
import AccountCategories from './AccountCategories';
import CategoryDetail from './CategoryDetail';
import SupportTab from './SupportTab';

const UserDashboard = ({ user, logout, setUser }) => {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [purchasedAccounts, setPurchasedAccounts] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [paymentSettings, setPaymentSettings] = useState(null);
  const [showAdModal, setShowAdModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [loading, setLoading] = useState(false);

  const [adForm, setAdForm] = useState({
    campaign_type: 'website',
    daily_budget: '',
    duration_days: '',
    target_country: '',
    target_url: '',
    whatsapp_number: '',
    ad_title: '',
    ad_description: '',
    target_age_group: '',
    form_questions: '',
    ad_image_url: '',
    ad_video_url: ''
  });

  const [paymentAmount, setPaymentAmount] = useState('');

  const [passwordForm, setPasswordForm] = useState({
    old_password: '',
    new_password: '',
    confirm_password: ''
  });

  useEffect(() => {
    loadData();
    // Refresh data every 10 seconds to see updates
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [purchasedRes, campaignsRes, paymentsRes, settingsRes] = await Promise.all([
        axios.get(`${API}/accounts/purchased`, { headers: getAuthHeaders() }),
        axios.get(`${API}/campaigns/my`, { headers: getAuthHeaders() }),
        axios.get(`${API}/payment/my-requests`, { headers: getAuthHeaders() }),
        axios.get(`${API}/payment/settings`)
      ]);
      setPurchasedAccounts(purchasedRes.data);
      setCampaigns(campaignsRes.data);
      setPaymentRequests(paymentsRes.data);
      setPaymentSettings(settingsRes.data);

      // Refresh user balance
      const userRes = await axios.get(`${API}/auth/me`, { headers: getAuthHeaders() });
      setUser(userRes.data);
    } catch (error) {
      toast.error('İçerik yüklenirken hata oluştu');
    }
  };

  const createAdCampaign = async () => {
    if (!selectedAccount) return;
    
    const totalBudget = parseFloat(adForm.daily_budget) * parseInt(adForm.duration_days);
    
    if (user.balance < totalBudget) {
      toast.error('Yetersiz bakiye');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/campaigns/create`, {
        ...adForm,
        account_id: selectedAccount.id,
        daily_budget: parseFloat(adForm.daily_budget),
        duration_days: parseInt(adForm.duration_days)
      }, { headers: getAuthHeaders() });
      toast.success('Reklam talebiniz alındı. Onay bekleniyor.');
      setShowAdModal(false);
      setAdForm({
        campaign_type: 'website',
        daily_budget: '',
        duration_days: '',
        target_country: '',
        target_url: '',
        whatsapp_number: '',
        ad_title: '',
        ad_description: '',
        target_age_group: '',
        form_questions: '',
        ad_image_url: '',
        ad_video_url: ''
      });
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Reklam oluşturma başarısız');
    }
    setLoading(false);
  };

  const createPaymentRequest = async () => {
    if (parseFloat(paymentAmount) < 50) {
      toast.error('Minimum 50 USDT yükleme yapabilirsiniz');
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API}/payment/request`, {
        amount_usdt: parseFloat(paymentAmount)
      }, { headers: getAuthHeaders() });
      toast.success('Ödeme talebiniz alındı!');
      setShowPaymentModal(false);
      setPaymentAmount('');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ödeme talebi oluşturulamadı');
    }
    setLoading(false);
  };

  const deleteAccount = async (accountId) => {
    if (!window.confirm('Bu hesabı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz!')) {
      return;
    }
    
    setLoading(true);
    try {
      await axios.delete(`${API}/accounts/purchased/${accountId}`, { headers: getAuthHeaders() });
      toast.success('Hesap silindi');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Hesap silinemedi');
    }
    setLoading(false);
  };

  const downloadLeads = (campaign) => {
    if (!campaign.lead_data) {
      toast.error('Henüz potansiyel müşteri yok');
      return;
    }
    
    try {
      const leads = JSON.parse(campaign.lead_data);
      let txtContent = `${campaign.ad_title} - Potansiyel Müşteriler\n`;
      txtContent += `===========================================\n\n`;
      
      leads.forEach((lead, idx) => {
        txtContent += `Potansiyel #${idx + 1}:\n`;
        Object.entries(lead).forEach(([key, value]) => {
          txtContent += `  ${key}: ${value}\n`;
        });
        txtContent += `\n`;
      });
      
      const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `potansiyel_musteriler_${campaign.id}.txt`;
      link.click();
      URL.revokeObjectURL(url);
      
      toast.success('Potansiyel müşteriler indirildi');
    } catch (error) {
      toast.error('İndirme başarısız');
    }
  };

  const downloadAccountInfo = (account) => {
    let txtContent = `Facebook Hesap Bilgileri\n`;
    txtContent += `===========================================\n\n`;
    txtContent += `Facebook ID: ${account.fb_id}\n`;
    txtContent += `Email: ${account.email}\n`;
    txtContent += `Şifre: ${account.password}\n`;
    txtContent += `Cookie: ${account.cookie}\n`;
    txtContent += `\n`;
    txtContent += `Satın Alma Tarihi: ${new Date(account.sold_at).toLocaleString('tr-TR')}\n`;
    txtContent += `Kategori: ${account.category_name}\n`;
    
    const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `facebook_hesap_${account.fb_id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast.success('Hesap bilgileri indirildi');
  };

  const changePassword = async () => {
    if (!passwordForm.old_password || !passwordForm.new_password || !passwordForm.confirm_password) {
      toast.error('Lütfen tüm alanları doldurun');
      return;
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('Yeni şifreler eşleşmiyor');
      return;
    }

    if (passwordForm.new_password.length < 6) {
      toast.error('Yeni şifre en az 6 karakter olmalı');
      return;
    }

    setLoading(true);
    try {
      await axios.post(
        `${API}/auth/change-password`,
        {
          old_password: passwordForm.old_password,
          new_password: passwordForm.new_password
        },
        { headers: getAuthHeaders() }
      );
      toast.success('Şifreniz başarıyla değiştirildi');
      setPasswordForm({ old_password: '', new_password: '', confirm_password: '' });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Şifre değiştirilemedi');
    }
    setLoading(false);
  };

  const deleteCampaign = async (campaignId) => {
    if (!window.confirm('Bu reklamı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz! (Beklemede ise bakiye iade edilir)')) {
      return;
    }
    
    setLoading(true);
    try {
      await axios.delete(`${API}/campaigns/${campaignId}`, { headers: getAuthHeaders() });
      toast.success('Reklam silindi');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Reklam silinemedi');
    }
    setLoading(false);
  };

  const getStatusBadge = (status) => {
    const variants = {
      pending: { label: 'Onay Bekliyor', className: 'bg-yellow-500/20 text-yellow-500' },
      approved: { label: 'Onaylandı', className: 'bg-green-500/20 text-green-500' },
      active: { label: 'Aktif', className: 'bg-blue-500/20 text-blue-500' },
      rejected: { label: 'Reddedildi', className: 'bg-red-500/20 text-red-500' }
    };
    const variant = variants[status] || variants.pending;
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  return (
    <div className="min-h-screen bg-black" data-testid="user-dashboard">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Paneliniz</h1>
            <div className="flex items-center gap-4">
              <div className="glass px-4 py-2 rounded-lg flex items-center gap-2">
                <Wallet className="w-5 h-5 text-red-500" />
                <span className="text-white font-semibold" data-testid="user-balance">{user.balance.toFixed(2)} TL</span>
              </div>
              <Button 
                data-testid="user-logout-btn"
                onClick={logout}
                variant="outline" 
                size="sm"
                className="border-white/20 text-white hover:bg-white/5"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Çıkış
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="accounts" className="space-y-6">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger data-testid="tab-accounts" value="accounts" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Hesap Satın Al
            </TabsTrigger>
            <TabsTrigger data-testid="tab-my-accounts" value="my-accounts" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              <FileText className="w-4 h-4 mr-2" />
              Satın Aldıklarım
            </TabsTrigger>
            <TabsTrigger data-testid="tab-campaigns" value="campaigns" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              <TrendingUp className="w-4 h-4 mr-2" />
              Reklamlarım
            </TabsTrigger>
            <TabsTrigger data-testid="tab-payments" value="payments" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              <DollarSign className="w-4 h-4 mr-2" />
              Bakiye Yükle
            </TabsTrigger>
            <TabsTrigger data-testid="tab-support" value="support" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              Destek
            </TabsTrigger>
            <TabsTrigger data-testid="tab-settings" value="settings" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              Ayarlar
            </TabsTrigger>
          </TabsList>

          {/* Available Accounts */}
          <TabsContent value="accounts" data-testid="accounts-tab-content">
            {!selectedCategory ? (
              <AccountCategories onSelectCategory={setSelectedCategory} user={user} />
            ) : (
              <CategoryDetail 
                categoryName={selectedCategory} 
                onBack={() => setSelectedCategory(null)}
                user={user}
                setUser={setUser}
                loadData={loadData}
              />
            )}
          </TabsContent>

          {/* Purchased Accounts */}
          <TabsContent value="my-accounts" data-testid="my-accounts-tab-content">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {purchasedAccounts.map((account) => {
                // Check if campaign exists for this account
                const hasCampaign = campaigns.some(c => c.account_id === account.id);
                
                return (
                  <Card key={account.id} className="bg-white/5 border-white/10 text-white" data-testid={`purchased-account-${account.id}`}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">Facebook Hesabı</CardTitle>
                          <CardDescription className="text-gray-400">ID: {account.fb_id}</CardDescription>
                        </div>
                        <div className="flex gap-2">
                          {hasCampaign ? (
                            <Badge className="bg-green-500/20 text-green-500">Reklam Girildi</Badge>
                          ) : (
                            <Button 
                              data-testid={`create-ad-btn-${account.id}`}
                              onClick={() => { setSelectedAccount(account); setShowAdModal(true); }}
                              size="sm"
                              className="bg-red-600 hover:bg-red-700 text-white"
                            >
                              Oto Reklam Gir
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Email:</span>
                          <span className="font-mono">{account.email}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Şifre:</span>
                          <span className="font-mono">{account.password}</span>
                        </div>
                        <div className="text-sm">
                          <span className="text-gray-400">Cookie:</span>
                          <pre className="mt-1 p-2 bg-black/50 rounded text-xs overflow-x-auto">{account.cookie}</pre>
                        </div>
                        <div className="pt-3 border-t border-white/10 flex gap-2">
                          <Button 
                            data-testid={`download-account-btn-${account.id}`}
                            onClick={() => downloadAccountInfo(account)}
                            size="sm"
                            variant="outline"
                            className="flex-1 border-blue-500/50 text-blue-500 hover:bg-blue-500/10"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Hesap Bilgilerini İndir
                          </Button>
                          <Button 
                            data-testid={`delete-account-btn-${account.id}`}
                            onClick={() => deleteAccount(account.id)}
                            size="sm"
                            variant="outline"
                            className="border-red-500/50 text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
              {purchasedAccounts.length === 0 && (
                <div className="col-span-full text-center py-12 text-gray-400">
                  Henüz hesap satın almadınız.
                </div>
              )}
            </div>
          </TabsContent>

          {/* Campaigns */}
          <TabsContent value="campaigns" data-testid="campaigns-tab-content">
            <div className="space-y-4">
              {campaigns.map((campaign) => (
                <Card key={campaign.id} className="bg-white/5 border-white/10 text-white" data-testid={`campaign-${campaign.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{campaign.ad_title}</CardTitle>
                        <CardDescription className="text-gray-400 capitalize">{campaign.campaign_type} Reklamı</CardDescription>
                      </div>
                      <div className="flex gap-2 items-center">
                        {getStatusBadge(campaign.status)}
                        <Button
                          data-testid={`delete-campaign-btn-${campaign.id}`}
                          onClick={() => deleteCampaign(campaign.id)}
                          size="sm"
                          variant="outline"
                          className="border-red-500/50 text-red-500 hover:bg-red-500/10 h-8 w-8 p-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      {/* Budget Info */}
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-gray-400">Günlük Bütçe</p>
                          <p className="text-lg font-semibold">{campaign.daily_budget} TL</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Süre</p>
                          <p className="text-lg font-semibold">{campaign.duration_days} gün</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Toplam Bütçe</p>
                          <p className="text-lg font-semibold text-red-500">{(campaign.daily_budget * campaign.duration_days).toFixed(2)} TL</p>
                        </div>
                      </div>

                      {/* Statistics */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-black/30 p-4 rounded-lg">
                        <div>
                          <p className="text-sm text-gray-400">Görüntülenme</p>
                          <p className="text-2xl font-bold text-blue-500">{campaign.impressions?.toLocaleString() || 0}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Tıklama</p>
                          <p className="text-2xl font-bold text-green-500">{campaign.clicks?.toLocaleString() || 0}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Potansiyel Müşteri</p>
                          <p className="text-2xl font-bold text-purple-500">{campaign.leads || 0}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Harcanan</p>
                          <p className="text-2xl font-bold text-red-500">{campaign.spent?.toFixed(2) || '0.00'} ₺</p>
                        </div>
                      </div>

                      {/* Campaign Details */}
                      <div className="space-y-2">
                        <div>
                          <p className="text-sm text-gray-400">Hedef Yaş Kitlesi</p>
                          <p className="text-sm">{campaign.target_age_group}</p>
                        </div>
                        {campaign.target_country && (
                          <div>
                            <p className="text-sm text-gray-400">Hedef Ülke</p>
                            <p className="text-sm">{campaign.target_country}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-sm text-gray-400 mb-1">Açıklama</p>
                          <p className="text-sm">{campaign.ad_description}</p>
                        </div>
                      </div>

                      {/* Lead Data */}
                      {campaign.lead_data && campaign.campaign_type === 'lead' && (
                        <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                          <div className="flex justify-between items-center mb-3">
                            <p className="text-sm font-semibold text-purple-500">📊 Potansiyel Müşteri Bilgileri</p>
                            <Button 
                              data-testid={`download-leads-btn-${campaign.id}`}
                              onClick={() => downloadLeads(campaign)}
                              size="sm"
                              className="bg-purple-600 hover:bg-purple-700 text-white"
                            >
                              <Download className="w-4 h-4 mr-2" />
                              İndir
                            </Button>
                          </div>
                          <div className="space-y-2 max-h-60 overflow-y-auto">
                            {(() => {
                              try {
                                const leads = JSON.parse(campaign.lead_data);
                                return leads.map((lead, idx) => (
                                  <div key={idx} className="bg-black/30 p-3 rounded text-sm">
                                    <p className="font-semibold text-white mb-1">Potansiyel #{idx + 1}</p>
                                    {Object.entries(lead).map(([key, value]) => (
                                      <p key={key} className="text-gray-300">
                                        <span className="text-gray-400">{key}:</span> {value}
                                      </p>
                                    ))}
                                  </div>
                                ));
                              } catch {
                                return <p className="text-sm text-gray-400">Veri yükleniyor...</p>;
                              }
                            })()}
                          </div>
                        </div>
                      )}

                      {/* Media */}
                      {campaign.ad_image_url && (
                        <div>
                          <p className="text-sm text-gray-400 mb-2">Reklam Görseli</p>
                          <img src={campaign.ad_image_url} alt="Ad" className="max-w-xs rounded-lg border border-white/10" />
                        </div>
                      )}
                      {campaign.ad_video_url && (
                        <div>
                          <p className="text-sm text-gray-400 mb-2">Reklam Videosu</p>
                          <a href={campaign.ad_video_url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline text-sm">
                            {campaign.ad_video_url}
                          </a>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {campaigns.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  Henüz reklam talebiniz bulunmamaktadır.
                </div>
              )}
            </div>
          </TabsContent>

          {/* Payments */}
          <TabsContent value="payments" data-testid="payments-tab-content">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Payment Form */}
              <Card className="bg-white/5 border-white/10 text-white">
                <CardHeader>
                  <CardTitle>Bakiye Yükle</CardTitle>
                  <CardDescription className="text-gray-400">USDT ile bakiye yükleyin (Minimum 50 USDT)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {paymentSettings && (
                    <>
                      {paymentSettings.usdt_qr_code_base64 && (
                        <div className="bg-white p-4 rounded-lg">
                          <img src={paymentSettings.usdt_qr_code_base64} alt="QR Code" className="w-48 h-48 mx-auto" />
                        </div>
                      )}
                      {paymentSettings.usdt_wallet_address && (
                        <div>
                          <Label className="text-gray-400">Cüzdan Adresi</Label>
                          <div className="mt-2 p-3 bg-black/50 rounded border border-white/10">
                            <code className="text-sm break-all">{paymentSettings.usdt_wallet_address}</code>
                          </div>
                        </div>
                      )}
                      <div>
                        <Label className="text-gray-400">Güncel Kur: 1 USDT = {paymentSettings.usdt_try_rate?.toFixed(2)} TL</Label>
                      </div>
                      <div>
                        <Label>Göndereceğiniz USDT Miktarı</Label>
                        <Input
                          data-testid="payment-amount-input"
                          type="number"
                          min="50"
                          step="0.01"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          className="bg-white/5 border-white/20 text-white mt-2"
                          placeholder="Minimum 50 USDT"
                        />
                        {paymentAmount && parseFloat(paymentAmount) >= 50 && (
                          <p className="text-sm text-gray-400 mt-2">
                            Tahmini Bakiye: {(parseFloat(paymentAmount) * paymentSettings.usdt_try_rate).toFixed(2)} TL
                          </p>
                        )}
                      </div>
                      <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded text-sm text-yellow-500">
                        ⚠️ Minimum 50 USDT yükleme yapabilirsiniz
                      </div>
                      <Button 
                        data-testid="payment-submit-btn"
                        onClick={createPaymentRequest}
                        disabled={loading || !paymentAmount || parseFloat(paymentAmount) < 50}
                        className="w-full bg-red-600 hover:bg-red-700 text-white"
                      >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                        Ödeme Yaptım
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Payment History */}
              <Card className="bg-white/5 border-white/10 text-white">
                <CardHeader>
                  <CardTitle>Ödeme Taleplerim</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {paymentRequests.map((request) => (
                      <div key={request.id} className="p-4 bg-black/50 rounded-lg border border-white/10" data-testid={`payment-request-${request.id}`}>
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold">{request.amount_usdt} USDT</p>
                            <p className="text-sm text-gray-400">{request.amount_tl.toFixed(2)} TL</p>
                          </div>
                          {getStatusBadge(request.status)}
                        </div>
                        <p className="text-xs text-gray-500">
                          {new Date(request.created_at).toLocaleString('tr-TR')}
                        </p>
                      </div>
                    ))}
                    {paymentRequests.length === 0 && (
                      <p className="text-center py-8 text-gray-400">Henüz ödeme talebiniz yok</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Support Tab */}
          <TabsContent value="support" data-testid="support-tab-content">
            <SupportTab user={user} />
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" data-testid="settings-tab-content">
            <Card className="bg-white/5 border-white/10 text-white max-w-lg mx-auto">
              <CardHeader>
                <CardTitle>Şifre Değiştir</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Mevcut Şifre</Label>
                  <Input
                    type="password"
                    value={passwordForm.old_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                  />
                </div>
                <div>
                  <Label>Yeni Şifre</Label>
                  <Input
                    type="password"
                    value={passwordForm.new_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                  />
                </div>
                <div>
                  <Label>Yeni Şifre (Tekrar)</Label>
                  <Input
                    type="password"
                    value={passwordForm.confirm_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                  />
                </div>
                <Button 
                  onClick={changePassword}
                  disabled={loading}
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Şifreyi Değiştir
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Ad Campaign Modal */}
      <Dialog open={showAdModal} onOpenChange={setShowAdModal}>
        <DialogContent className="bg-black border border-white/20 text-white max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="ad-campaign-dialog">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Reklam Oluştur</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Reklam Türü</Label>
              <Select value={adForm.campaign_type} onValueChange={(value) => setAdForm({ ...adForm, campaign_type: value })}>
                <SelectTrigger data-testid="ad-type-select" className="bg-white/5 border-white/20 text-white mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-black border-white/20">
                  <SelectItem value="website">Website Reklamı</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp Reklamı</SelectItem>
                  <SelectItem value="lead">Potansiyel Müşteri Reklamı</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Target Country */}
            <div>
              <Label>Hedef Ülke</Label>
              <Input
                data-testid="ad-target-country-input"
                value={adForm.target_country}
                onChange={(e) => setAdForm({ ...adForm, target_country: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
                placeholder="Türkiye"
              />
            </div>

            {adForm.campaign_type === 'website' && (
              <div>
                <Label>Hedef URL</Label>
                <Input
                  data-testid="ad-target-url-input"
                  type="url"
                  value={adForm.target_url}
                  onChange={(e) => setAdForm({ ...adForm, target_url: e.target.value })}
                  className="bg-white/5 border-white/20 text-white mt-2"
                  placeholder="https://"
                />
              </div>
            )}

            {adForm.campaign_type === 'whatsapp' && (
              <div>
                <Label>WhatsApp Numarası</Label>
                <Input
                  data-testid="ad-whatsapp-input"
                  type="tel"
                  value={adForm.whatsapp_number}
                  onChange={(e) => setAdForm({ ...adForm, whatsapp_number: e.target.value })}
                  className="bg-white/5 border-white/20 text-white mt-2"
                  placeholder="+90..."
                />
              </div>
            )}

            <div>
              <Label>Reklam Başlığı</Label>
              <Input
                data-testid="ad-title-input"
                value={adForm.ad_title}
                onChange={(e) => setAdForm({ ...adForm, ad_title: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
            </div>

            <div>
              <Label>Reklam Açıklaması</Label>
              <Textarea
                data-testid="ad-description-input"
                value={adForm.ad_description}
                onChange={(e) => setAdForm({ ...adForm, ad_description: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
                rows={3}
              />
            </div>

            <div>
              <Label>Hedef Yaş Kitlesi</Label>
              <Input
                data-testid="ad-age-group-input"
                value={adForm.target_age_group}
                onChange={(e) => setAdForm({ ...adForm, target_age_group: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
                placeholder="18-65"
              />
            </div>

            {/* Lead Form Questions */}
            {adForm.campaign_type === 'lead' && (
              <div>
                <Label>Formda Sorulacak Sorular</Label>
                <Textarea
                  data-testid="ad-form-questions-input"
                  value={adForm.form_questions}
                  onChange={(e) => setAdForm({ ...adForm, form_questions: e.target.value })}
                  className="bg-white/5 border-white/20 text-white mt-2"
                  rows={4}
                  placeholder="Her satıra bir soru yazın:&#10;Ad Soyad&#10;Telefon&#10;Email&#10;Mesaj"
                />
                <p className="text-xs text-gray-400 mt-1">Her satıra bir soru yazın</p>
              </div>
            )}

            {/* Ad Image Upload */}
            <div>
              <Label>Reklam Görseli Yükle</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setAdForm({ ...adForm, ad_image_url: reader.result });
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
              {adForm.ad_image_url && (
                <img src={adForm.ad_image_url} alt="Preview" className="w-32 h-32 object-cover rounded mt-2" />
              )}
              <p className="text-xs text-gray-400 mt-1">Veya URL girip Enter'a basın</p>
              <Input
                data-testid="ad-image-url-input"
                value={adForm.ad_image_url}
                onChange={(e) => setAdForm({ ...adForm, ad_image_url: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
                placeholder="https://..."
              />
            </div>

            {/* Ad Video Upload */}
            <div>
              <Label>Reklam Videosu Yükle (Opsiyonel)</Label>
              <Input
                type="file"
                accept="video/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setAdForm({ ...adForm, ad_video_url: reader.result });
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
              <p className="text-xs text-gray-400 mt-1">Veya video URL'si girin</p>
              <Input
                data-testid="ad-video-url-input"
                value={adForm.ad_video_url}
                onChange={(e) => setAdForm({ ...adForm, ad_video_url: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
                placeholder="https://... (YouTube, Vimeo vb.)"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Günlük Bütçe (TL)</Label>
                <Input
                  data-testid="ad-daily-budget-input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={adForm.daily_budget}
                  onChange={(e) => setAdForm({ ...adForm, daily_budget: e.target.value })}
                  className="bg-white/5 border-white/20 text-white mt-2"
                />
              </div>
              <div>
                <Label>Kaç Günlük</Label>
                <Input
                  data-testid="ad-duration-input"
                  type="number"
                  min="1"
                  value={adForm.duration_days}
                  onChange={(e) => setAdForm({ ...adForm, duration_days: e.target.value })}
                  className="bg-white/5 border-white/20 text-white mt-2"
                />
              </div>
            </div>

            {adForm.daily_budget && adForm.duration_days && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
                <p className="text-sm text-gray-300">
                  Toplam Bütçe: <span className="text-red-500 font-bold">{(parseFloat(adForm.daily_budget) * parseInt(adForm.duration_days)).toFixed(2)} TL</span>
                </p>
                <p className="text-sm text-gray-400 mt-1">Mevcut Bakiye: {user.balance.toFixed(2)} TL</p>
              </div>
            )}

            <Button 
              data-testid="ad-submit-btn"
              onClick={createAdCampaign}
              disabled={loading || !adForm.daily_budget || !adForm.duration_days || (parseFloat(adForm.daily_budget) * parseInt(adForm.duration_days)) > user.balance}
              className="w-full bg-red-600 hover:bg-red-700 text-white"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Reklam Talebi Oluştur
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* WhatsApp Button */}
      <a
        href="https://wa.me/995599325253"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="whatsapp-button-dashboard"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
      >
        <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
        </svg>
      </a>
    </div>
  );
};

export default UserDashboard;
