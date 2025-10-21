import React, { useState } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { API, getAuthHeaders } from '@/App';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, TrendingUp, MousePointer, Users, DollarSign } from 'lucide-react';

const CampaignDetailModal = ({ campaign, open, onClose, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    impressions: 0,
    clicks: 0,
    leads: 0,
    spent: 0
  });
  const [status, setStatus] = useState('pending');
  const [leadData, setLeadData] = useState('');

  // Update stats when campaign changes
  React.useEffect(() => {
    if (campaign) {
      setStats({
        impressions: campaign.impressions || 0,
        clicks: campaign.clicks || 0,
        leads: campaign.leads || 0,
        spent: campaign.spent || 0
      });
      setStatus(campaign.status || 'pending');
    }
  }, [campaign]);

  if (!campaign) return null;

  const totalBudget = campaign.daily_budget * campaign.duration_days;
  const ctr = stats.impressions > 0 ? ((stats.clicks / stats.impressions) * 100).toFixed(2) : '0.00';
  const costPerLead = stats.leads > 0 ? (stats.spent / stats.leads).toFixed(2) : '0.00';
  
  // USD conversion (approximate USDT/TRY rate ~34.5)
  const usdtRate = 34.5;
  const spentUSD = (stats.spent / usdtRate).toFixed(2);

  const updateStats = async () => {
    setLoading(true);
    try {
      await axios.post(
        `${API}/admin/campaigns/${campaign.id}/update-status`,
        { ...stats, status },
        { headers: getAuthHeaders() }
      );
      toast.success('İstatistikler güncellendi');
      onUpdate();
    } catch (error) {
      toast.error('Güncelleme başarısız');
    }
    setLoading(false);
  };

  const addLead = async () => {
    if (!leadData.trim()) {
      toast.error('Lead bilgisi girin');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${API}/admin/campaigns/${campaign.id}/add-lead`,
        { lead_info: leadData },
        { headers: getAuthHeaders() }
      );
      toast.success(`Potansiyel müşteri eklendi! Toplam: ${response.data.total_leads}`);
      setLeadData('');
      onUpdate();
    } catch (error) {
      console.error('Lead ekleme hatası:', error);
      toast.error(error.response?.data?.detail || 'Ekleme başarısız');
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-black border border-white/20 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Reklam Detayı ve İstatistikler</DialogTitle>
          <p className="text-gray-400">Kullanıcı: {campaign.user_email} (ID: {campaign.user_id})</p>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Campaign Info */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg text-white">{campaign.ad_title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-gray-400">Tür:</span> <span className="capitalize">{campaign.campaign_type}</span>
                </div>
                <div>
                  <span className="text-gray-400">Günlük Bütçe:</span> <span>{campaign.daily_budget} TL</span>
                </div>
                <div>
                  <span className="text-gray-400">Süre:</span> <span>{campaign.duration_days} gün</span>
                </div>
                <div>
                  <span className="text-gray-400">Toplam Bütçe:</span> <span className="text-red-500 font-bold">{totalBudget} TL</span>
                </div>
              </div>
              <div><span className="text-gray-400">Hedef Yaş:</span> {campaign.target_age_group}</div>
              {campaign.target_country && <div><span className="text-gray-400">Hedef Ülke:</span> {campaign.target_country}</div>}
              {campaign.ad_description && (
                <div>
                  <span className="text-gray-400">Açıklama:</span>
                  <p className="text-white mt-1">{campaign.ad_description}</p>
                </div>
              )}
              {campaign.ad_image_url && (
                <div className="mt-4">
                  <p className="text-gray-400 mb-2">Reklam Görseli:</p>
                  <img src={campaign.ad_image_url} alt="Ad" className="max-w-md rounded-lg border border-white/20" />
                </div>
              )}
              {campaign.ad_video_url && (
                <div className="mt-4">
                  <p className="text-gray-400 mb-2">Reklam Videosu:</p>
                  <a href={campaign.ad_video_url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                    {campaign.ad_video_url}
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Statistics Dashboard */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-blue-500/10 border-blue-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-400">Görüntülenme</p>
                    <p className="text-2xl font-bold text-blue-500">{stats.impressions.toLocaleString()}</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-blue-500/50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-green-500/10 border-green-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-400">Tıklama</p>
                    <p className="text-2xl font-bold text-green-500">{stats.clicks.toLocaleString()}</p>
                  </div>
                  <MousePointer className="w-8 h-8 text-green-500/50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-purple-500/10 border-purple-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-400">Potansiyel</p>
                    <p className="text-2xl font-bold text-purple-500">{stats.leads}</p>
                  </div>
                  <Users className="w-8 h-8 text-purple-500/50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-red-500/10 border-red-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-400">Harcanan</p>
                    <p className="text-2xl font-bold text-red-500">${spentUSD}</p>
                    <p className="text-xs text-gray-500">{stats.spent.toFixed(2)} ₺</p>
                  </div>
                  <DollarSign className="w-8 h-8 text-red-500/50" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-4">
                <p className="text-xs text-gray-400">CTR (Tıklama Oranı)</p>
                <p className="text-xl font-bold text-white">{ctr}%</p>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-4">
                <p className="text-xs text-gray-400">Potansiyel Başına Maliyet</p>
                <p className="text-xl font-bold text-white">{costPerLead} ₺</p>
              </CardContent>
            </Card>
          </div>

          {/* Update Stats */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg text-white">İstatistikleri Güncelle</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Görüntülenme</Label>
                  <Input
                    type="number"
                    value={stats.impressions}
                    onChange={(e) => setStats({ ...stats, impressions: parseInt(e.target.value) || 0 })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                  />
                </div>
                <div>
                  <Label>Tıklama</Label>
                  <Input
                    type="number"
                    value={stats.clicks}
                    onChange={(e) => setStats({ ...stats, clicks: parseInt(e.target.value) || 0 })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                  />
                </div>
                <div>
                  <Label>Potansiyel Müşteri</Label>
                  <Input
                    type="number"
                    value={stats.leads}
                    onChange={(e) => setStats({ ...stats, leads: parseInt(e.target.value) || 0 })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                  />
                </div>
                <div>
                  <Label>Harcanan (USD)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="USD cinsinden"
                    onChange={(e) => {
                      const usdAmount = parseFloat(e.target.value) || 0;
                      const tryAmount = usdAmount * usdtRate;
                      setStats({ ...stats, spent: tryAmount });
                    }}
                    className="bg-white/5 border-white/20 text-white mt-2"
                  />
                  <p className="text-xs text-gray-400 mt-1">TL: {stats.spent.toFixed(2)} ₺</p>
                </div>
              </div>

              <div>
                <Label>Reklam Durumu</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="bg-white/5 border-white/20 text-white mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-black border-white/20">
                    <SelectItem value="pending">Beklemede</SelectItem>
                    <SelectItem value="reviewing">Değerlendirmede</SelectItem>
                    <SelectItem value="approved">Onaylandı</SelectItem>
                    <SelectItem value="active">Aktif</SelectItem>
                    <SelectItem value="completed">Tamamlandı</SelectItem>
                    <SelectItem value="rejected">Reddedildi</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button 
                onClick={updateStats}
                disabled={loading}
                className="w-full bg-red-600 hover:bg-red-700"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Güncelle ve Müşteriye Bildir
              </Button>
            </CardContent>
          </Card>

          {/* Add Lead Data */}
          {campaign.campaign_type === 'lead' && (
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-lg text-white">Potansiyel Müşteri Ekle</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  value={leadData}
                  onChange={(e) => setLeadData(e.target.value)}
                  className="bg-white/5 border-white/20 text-white"
                  rows={4}
                  placeholder='{"name": "Ahmet Yılmaz", "phone": "+905551234567", "email": "ahmet@example.com"}'
                />
                <p className="text-xs text-gray-400">JSON formatında potansiyel müşteri bilgisi girin</p>
                <Button 
                  onClick={addLead}
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Potansiyel Ekle ve Müşteriye Bildir
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CampaignDetailModal;
