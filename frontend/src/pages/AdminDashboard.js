import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { API, getAuthHeaders } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LogOut, Plus, Trash2, Check, X, Settings as SettingsIcon, BarChart3, Users, ShoppingBag, TrendingUp, DollarSign, Loader2, Eye } from 'lucide-react';
import CampaignDetailModal from './CampaignDetailModal';
import AdminSupportTab from './AdminSupportTab';

const AdminDashboard = ({ user, logout }) => {
  const [stats, setStats] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [settings, setSettings] = useState(null);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [loading, setLoading] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    old_password: '',
    new_password: '',
    confirm_password: ''
  });

  const [accountForm, setAccountForm] = useState({
    category_name: '',
    fb_id: '',
    email: '',
    password: '',
    cookie: '',
    price: ''
  });

  const [settingsForm, setSettingsForm] = useState({
    telegram_bot_token: '',
    telegram_chat_id: '',
    usdt_wallet_address: '',
    usdt_qr_code_base64: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, accountsRes, campaignsRes, paymentsRes, settingsRes] = await Promise.all([
        axios.get(`${API}/admin/stats`, { headers: getAuthHeaders() }),
        axios.get(`${API}/admin/accounts`, { headers: getAuthHeaders() }),
        axios.get(`${API}/admin/campaigns`, { headers: getAuthHeaders() }),
        axios.get(`${API}/admin/payment-requests`, { headers: getAuthHeaders() }),
        axios.get(`${API}/admin/settings`, { headers: getAuthHeaders() })
      ]);
      setStats(statsRes.data);
      setAccounts(accountsRes.data);
      setCampaigns(campaignsRes.data);
      setPaymentRequests(paymentsRes.data);
      setSettings(settingsRes.data);
      setSettingsForm({
        telegram_bot_token: settingsRes.data.telegram_bot_token || '',
        telegram_chat_id: settingsRes.data.telegram_chat_id || '',
        usdt_wallet_address: settingsRes.data.usdt_wallet_address || '',
        usdt_qr_code_base64: settingsRes.data.usdt_qr_code_base64 || ''
      });
    } catch (error) {
      toast.error('İçerik yüklenirken hata oluştu');
    }
  };

  const createAccount = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/admin/accounts`, {
        ...accountForm,
        price: parseFloat(accountForm.price)
      }, { headers: getAuthHeaders() });
      toast.success('Hesap başarıyla eklendi');
      setShowAccountModal(false);
      setAccountForm({
        category_name: '',
        fb_id: '',
        email: '',
        password: '',
        cookie: '',
        price: ''
      });
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Hesap eklenemedi');
    }
    setLoading(false);
  };

  const deleteAccount = async (accountId) => {
    if (!window.confirm('Bu hesabı silmek istediğinizden emin misiniz?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API}/admin/accounts/${accountId}`, { headers: getAuthHeaders() });
      toast.success('Hesap silindi');
      loadData();
    } catch (error) {
      toast.error('Hesap silinemedi');
    }
    setLoading(false);
  };

  const approveCampaign = async (campaignId) => {
    setLoading(true);
    try {
      await axios.post(`${API}/admin/campaigns/${campaignId}/approve`, {}, { headers: getAuthHeaders() });
      toast.success('Kampanya onaylandı');
      loadData();
    } catch (error) {
      toast.error('Kampanya onaylandı');
    }
    setLoading(false);
  };

  const rejectCampaign = async (campaignId) => {
    if (!window.confirm('Kampanyayı reddetmek istediğinizden emin misiniz? Bakiye iade edilecek.')) return;
    setLoading(true);
    try {
      await axios.post(`${API}/admin/campaigns/${campaignId}/reject`, {}, { headers: getAuthHeaders() });
      toast.success('Kampanya reddedildi ve bakiye iade edildi');
      loadData();
    } catch (error) {
      toast.error('Kampanya reddedilemedi');
    }
    setLoading(false);
  };

  const approvePayment = async (requestId) => {
    setLoading(true);
    try {
      await axios.post(`${API}/admin/payment-requests/${requestId}/approve`, {}, { headers: getAuthHeaders() });
      toast.success('Ödeme onaylandı');
      loadData();
    } catch (error) {
      toast.error('Ödeme onaylandı');
    }
    setLoading(false);
  };

  const rejectPayment = async (requestId) => {
    if (!window.confirm('Ödemeyi reddetmek istediğinizden emin misiniz?')) return;
    setLoading(true);
    try {
      await axios.post(`${API}/admin/payment-requests/${requestId}/reject`, {}, { headers: getAuthHeaders() });
      toast.success('Ödeme reddedildi');
      loadData();
    } catch (error) {
      toast.error('Ödeme reddedilemedi');
    }
    setLoading(false);
  };

  const updateSettings = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/settings`, settingsForm, { headers: getAuthHeaders() });
      toast.success('Ayarlar güncellendi');
      loadData();
    } catch (error) {
      toast.error('Ayarlar güncellenemedi');
    }
    setLoading(false);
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
    <div className="min-h-screen bg-black" data-testid="admin-dashboard">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Admin Paneli</h1>
            <div className="flex items-center gap-4">
              <span className="text-gray-400">{user.email}</span>
              <Button 
                data-testid="admin-logout-btn"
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
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-8">
            <Card className="bg-white/5 border-white/10 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-400 flex items-center">
                  <Users className="w-4 h-4 mr-2" />
                  Kullanıcılar
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold" data-testid="stat-users">{stats.total_users}</p>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-white/10 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-400 flex items-center">
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  Toplam Hesap
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold" data-testid="stat-accounts">{stats.total_accounts}</p>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-white/10 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-400 flex items-center">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Satılan
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold" data-testid="stat-sold">{stats.sold_accounts}</p>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-white/10 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-400 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Bekleyen Reklam
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-yellow-500" data-testid="stat-pending-campaigns">{stats.pending_campaigns}</p>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-white/10 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-400 flex items-center">
                  <DollarSign className="w-4 h-4 mr-2" />
                  Bekleyen Ödeme
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-yellow-500" data-testid="stat-pending-payments">{stats.pending_payments}</p>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-white/10 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-400 flex items-center">
                  Açık Destek
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-yellow-500">{stats.open_tickets || 0}</p>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="accounts" className="space-y-6">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger data-testid="admin-tab-accounts" value="accounts" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              Hesaplar
            </TabsTrigger>
            <TabsTrigger data-testid="admin-tab-campaigns" value="campaigns" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              Reklam Talepleri
            </TabsTrigger>
            <TabsTrigger data-testid="admin-tab-payments" value="payments" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              Ödeme Talepleri
            </TabsTrigger>
            <TabsTrigger data-testid="admin-tab-support" value="support" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              Destek Talepleri
            </TabsTrigger>
            <TabsTrigger data-testid="admin-tab-settings" value="settings" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
              Ayarlar
            </TabsTrigger>
          </TabsList>

          {/* Accounts Management */}
          <TabsContent value="accounts">
            <div className="mb-6">
              <Button 
                data-testid="add-account-btn"
                onClick={() => setShowAccountModal(true)}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Hesap Ekle
              </Button>
            </div>
            
            {/* Group accounts by category */}
            {(() => {
              const grouped = {};
              accounts.forEach(acc => {
                if (!grouped[acc.category_name]) {
                  grouped[acc.category_name] = [];
                }
                grouped[acc.category_name].push(acc);
              });

              return Object.entries(grouped).map(([category, accs]) => {
                const availableCount = accs.filter(a => !a.is_sold).length;
                const soldCount = accs.filter(a => a.is_sold).length;
                
                return (
                  <Card key={category} className="bg-white/5 border-white/10 text-white mb-6">
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <div>
                          <CardTitle className="text-xl">{category}</CardTitle>
                          <CardDescription className="text-gray-400 mt-1">
                            Toplam: {accs.length} | Stok: {availableCount} | Satılan: {soldCount}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {accs.map((account) => (
                          <Card key={account.id} className="bg-black/30 border-white/10 text-white">
                            <CardHeader className="pb-2">
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="text-sm font-semibold">ID: {account.fb_id}</p>
                                  <p className="text-xs text-gray-400">{account.email}</p>
                                </div>
                                <div className="flex gap-1">
                                  {account.is_sold ? (
                                    <Badge className="bg-green-500/20 text-green-500 text-xs">Satıldı</Badge>
                                  ) : (
                                    <Badge className="bg-blue-500/20 text-blue-500 text-xs">Stokta</Badge>
                                  )}
                                  <Button 
                                    data-testid={`delete-account-btn-${account.id}`}
                                    onClick={() => deleteAccount(account.id)}
                                    size="sm"
                                    variant="destructive"
                                    className="h-6 w-6 p-0"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent className="pt-2">
                              <p className="text-sm font-bold text-red-500">{account.price} TL</p>
                              {account.is_sold && (
                                <p className="text-xs text-gray-500 mt-1">
                                  Satış: {new Date(account.sold_at).toLocaleDateString('tr-TR')}
                                </p>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              });
            })()}
            
            {accounts.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                Henüz hesap eklenmedi
              </div>
            )}
          </TabsContent>

          {/* Campaigns */}
          <TabsContent value="campaigns">
            <div className="space-y-4">
              {campaigns.map((campaign) => (
                <Card key={campaign.id} className="bg-white/5 border-white/10 text-white" data-testid={`admin-campaign-${campaign.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{campaign.ad_title}</CardTitle>
                        <CardDescription className="text-gray-400 capitalize">{campaign.campaign_type} Reklamı</CardDescription>
                        <p className="text-xs text-gray-500 mt-1">Kullanıcı: {campaign.user_email} (ID: {campaign.user_id})</p>
                      </div>
                      <div className="flex gap-2 items-center">
                        {getStatusBadge(campaign.status)}
                        <Button
                          size="sm"
                          onClick={() => setSelectedCampaign(campaign)}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Detay
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-400">Günlük Bütçe</p>
                          <p className="font-semibold">{campaign.daily_budget} TL</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Süre</p>
                          <p className="font-semibold">{campaign.duration_days} gün</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Toplam</p>
                          <p className="font-semibold text-red-500">{(campaign.daily_budget * campaign.duration_days).toFixed(2)} TL</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Harcanan</p>
                          <p className="font-semibold">{campaign.spent?.toFixed(2) || '0.00'} TL</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 text-sm bg-black/30 p-3 rounded">
                        <div>
                          <p className="text-gray-400">Görüntülenme</p>
                          <p className="font-bold text-blue-500">{campaign.impressions?.toLocaleString() || 0}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Tıklama</p>
                          <p className="font-bold text-green-500">{campaign.clicks?.toLocaleString() || 0}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Potansiyel</p>
                          <p className="font-bold text-purple-500">{campaign.leads || 0}</p>
                        </div>
                      </div>

                      {campaign.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button 
                            data-testid={`approve-campaign-btn-${campaign.id}`}
                            onClick={() => approveCampaign(campaign.id)}
                            disabled={loading}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                          >
                            <Check className="w-4 h-4 mr-2" />
                            Onayla
                          </Button>
                          <Button 
                            data-testid={`reject-campaign-btn-${campaign.id}`}
                            onClick={() => rejectCampaign(campaign.id)}
                            disabled={loading}
                            variant="destructive"
                            className="flex-1"
                          >
                            <X className="w-4 h-4 mr-2" />
                            Reddet
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {campaigns.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  Henüz reklam talebi yok
                </div>
              )}
            </div>
          </TabsContent>

          {/* Payments */}
          <TabsContent value="payments">
            <div className="space-y-4">
              {paymentRequests.filter(p => p.status === 'pending').map((request) => (
                <Card key={request.id} className="bg-white/5 border-white/10 text-white" data-testid={`admin-payment-${request.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">Ödeme Talebi</CardTitle>
                        <CardDescription className="text-gray-400">Kullanıcı ID: {request.user_id}</CardDescription>
                      </div>
                      {getStatusBadge(request.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-gray-400">USDT Miktarı</p>
                          <p className="text-lg font-semibold">{request.amount_usdt} USDT</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">TL Karşılığı</p>
                          <p className="text-lg font-semibold">{request.amount_tl.toFixed(2)} TL</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Kur</p>
                          <p className="text-sm">{request.usdt_rate.toFixed(2)}</p>
                        </div>
                      </div>
                      <div className="text-sm text-gray-400">
                        Talep Tarihi: {new Date(request.created_at).toLocaleString('tr-TR')}
                      </div>
                      {request.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button 
                            data-testid={`approve-payment-btn-${request.id}`}
                            onClick={() => approvePayment(request.id)}
                            disabled={loading}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                          >
                            <Check className="w-4 h-4 mr-2" />
                            Onayla
                          </Button>
                          <Button 
                            data-testid={`reject-payment-btn-${request.id}`}
                            onClick={() => rejectPayment(request.id)}
                            disabled={loading}
                            variant="destructive"
                            className="flex-1"
                          >
                            <X className="w-4 h-4 mr-2" />
                            Reddet
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {paymentRequests.filter(p => p.status === 'pending').length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  Bekleyen ödeme talebi yok
                </div>
              )}
            </div>
          </TabsContent>

          {/* Support Tickets */}
          <TabsContent value="support">
            <AdminSupportTab />
          </TabsContent>

          {/* Settings */}
          <TabsContent value="settings">
            <div className="grid md:grid-cols-2 gap-6">
              {/* System Settings */}
              <Card className="bg-white/5 border-white/10 text-white">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <SettingsIcon className="w-5 h-5 mr-2" />
                    Sistem Ayarları
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-gray-300">Telegram Bot Token</Label>
                    <Input
                      data-testid="settings-telegram-token-input"
                      value={settingsForm.telegram_bot_token}
                      onChange={(e) => setSettingsForm({ ...settingsForm, telegram_bot_token: e.target.value })}
                      className="bg-white/5 border-white/20 text-white mt-2"
                      placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                    />
                  </div>
                  <div>
                    <Label className="text-gray-300">Telegram Chat ID</Label>
                    <Input
                      data-testid="settings-telegram-chat-input"
                      value={settingsForm.telegram_chat_id}
                      onChange={(e) => setSettingsForm({ ...settingsForm, telegram_chat_id: e.target.value })}
                      className="bg-white/5 border-white/20 text-white mt-2"
                      placeholder="123456789"
                    />
                  </div>
                  <div>
                    <Label className="text-gray-300">USDT Cüzdan Adresi</Label>
                    <Input
                      data-testid="settings-wallet-input"
                      value={settingsForm.usdt_wallet_address}
                      onChange={(e) => setSettingsForm({ ...settingsForm, usdt_wallet_address: e.target.value })}
                      className="bg-white/5 border-white/20 text-white mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-gray-300">USDT QR Kod (Resim Yükle)</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setSettingsForm({ ...settingsForm, usdt_qr_code_base64: reader.result });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="bg-white/5 border-white/20 text-white mt-2"
                    />
                    {settingsForm.usdt_qr_code_base64 && (
                      <img src={settingsForm.usdt_qr_code_base64} alt="QR" className="w-32 h-32 mt-2 rounded" />
                    )}
                  </div>
                  <Button 
                    data-testid="settings-save-btn"
                    onClick={updateSettings}
                    disabled={loading}
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Kaydet
                  </Button>
                </CardContent>
              </Card>

              {/* Password Change */}
              <Card className="bg-white/5 border-white/10 text-white">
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
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Account Modal */}
      <Dialog open={showAccountModal} onOpenChange={setShowAccountModal}>
        <DialogContent className="bg-black border border-white/20 text-white max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Hesap Ekle</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Kategori Adı</Label>
              <Input
                placeholder="Örn: 50 Dolar Limitli Hesaplar"
                value={accountForm.category_name}
                onChange={(e) => setAccountForm({ ...accountForm, category_name: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
            </div>
            <div>
              <Label>Facebook ID</Label>
              <Input
                value={accountForm.fb_id}
                onChange={(e) => setAccountForm({ ...accountForm, fb_id: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={accountForm.email}
                onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
            </div>
            <div>
              <Label>Şifre</Label>
              <Input
                value={accountForm.password}
                onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
            </div>
            <div>
              <Label>Cookie</Label>
              <Textarea
                value={accountForm.cookie}
                onChange={(e) => setAccountForm({ ...accountForm, cookie: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
                rows={3}
              />
            </div>
            <div>
              <Label>Fiyat (TL)</Label>
              <Input
                type="number"
                step="0.01"
                value={accountForm.price}
                onChange={(e) => setAccountForm({ ...accountForm, price: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
            </div>
            <Button 
              onClick={createAccount}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Hesap Ekle
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Campaign Detail Modal */}
      <CampaignDetailModal 
        campaign={selectedCampaign}
        open={!!selectedCampaign}
        onClose={() => setSelectedCampaign(null)}
        onUpdate={loadData}
      />
    </div>
  );
};

export default AdminDashboard;
