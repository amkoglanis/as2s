import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { API, getAuthHeaders } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Send, MessageCircle } from 'lucide-react';

const SupportTab = ({ user }) => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [formData, setFormData] = useState({
    subject: '',
    message: ''
  });
  const [telegramSettings, setTelegramSettings] = useState({
    telegram_bot_token: user.telegram_bot_token || '',
    telegram_chat_id: user.telegram_chat_id || ''
  });

  useEffect(() => {
    loadTickets();
    const interval = setInterval(loadTickets, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadTickets = async () => {
    try {
      const response = await axios.get(`${API}/support/my-tickets`, { headers: getAuthHeaders() });
      setTickets(response.data);
      
      // Update selected ticket if open
      if (selectedTicket) {
        const updated = response.data.find(t => t.id === selectedTicket.id);
        if (updated) setSelectedTicket(updated);
      }
    } catch (error) {
      console.error('Talepler yüklenemedi');
    }
  };

  const createTicket = async () => {
    if (!formData.subject || !formData.message) {
      toast.error('Lütfen tüm alanları doldurun');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/support/create`, formData, { headers: getAuthHeaders() });
      toast.success('Destek talebiniz oluşturuldu');
      setFormData({ subject: '', message: '' });
      setShowForm(false);
      loadTickets();
    } catch (error) {
      toast.error('Talep oluşturulamadı');
    }
    setLoading(false);
  };

  const replyToTicket = async () => {
    if (!replyMessage.trim()) {
      toast.error('Mesaj yazın');
      return;
    }

    setLoading(true);
    try {
      await axios.post(
        `${API}/support/${selectedTicket.id}/reply`,
        { message: replyMessage },
        { headers: getAuthHeaders() }
      );
      toast.success('Mesaj gönderildi');
      setReplyMessage('');
      loadTickets();
    } catch (error) {
      toast.error('Mesaj gönderilemedi');
    }
    setLoading(false);
  };

  const updateTelegramSettings = async () => {
    setLoading(true);
    try {
      await axios.put(
        `${API}/auth/update-telegram`,
        null,
        { 
          headers: getAuthHeaders(),
          params: telegramSettings
        }
      );
      toast.success('Telegram ayarları güncellendi');
    } catch (error) {
      toast.error('Güncellenemedi');
    }
    setLoading(false);
  };

  const getStatusBadge = (status) => {
    const variants = {
      open: { label: 'Açık', className: 'bg-green-500/20 text-green-500' },
      closed: { label: 'Kapatıldı', className: 'bg-gray-500/20 text-gray-500' }
    };
    const variant = variants[status] || variants.open;
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Telegram Settings */}
      <Card className="bg-white/5 border-white/10 text-white">
        <CardHeader>
          <CardTitle>Telegram Bildirim Ayarları</CardTitle>
          <p className="text-sm text-gray-400">Reklam güncellemeleri için Telegram bilgilerinizi girin</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Telegram Bot Token</Label>
            <Input
              value={telegramSettings.telegram_bot_token}
              onChange={(e) => setTelegramSettings({ ...telegramSettings, telegram_bot_token: e.target.value })}
              className="bg-white/5 border-white/20 text-white mt-2"
              placeholder="123456:ABC..."
            />
          </div>
          <div>
            <Label>Telegram Chat ID</Label>
            <Input
              value={telegramSettings.telegram_chat_id}
              onChange={(e) => setTelegramSettings({ ...telegramSettings, telegram_chat_id: e.target.value })}
              className="bg-white/5 border-white/20 text-white mt-2"
              placeholder="123456789"
            />
          </div>
          <Button 
            onClick={updateTelegramSettings}
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Kaydet
          </Button>
        </CardContent>
      </Card>

      {/* Support Tickets List */}
      <Card className="bg-white/5 border-white/10 text-white">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Destek Taleplerim</CardTitle>
            <Button 
              onClick={() => setShowForm(!showForm)}
              size="sm"
              className="bg-red-600 hover:bg-red-700"
            >
              {showForm ? 'İptal' : 'Yeni Talep'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showForm && (
            <div className="space-y-4 mb-6 p-4 bg-black/30 rounded-lg">
              <div>
                <Label>Konu</Label>
                <Input
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="bg-white/5 border-white/20 text-white mt-2"
                />
              </div>
              <div>
                <Label>Mesaj</Label>
                <Textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="bg-white/5 border-white/20 text-white mt-2"
                  rows={4}
                />
              </div>
              <Button 
                onClick={createTicket}
                disabled={loading}
                className="w-full bg-red-600 hover:bg-red-700"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Gönder
              </Button>
            </div>
          )}

          <div className="space-y-3">
            {tickets.map((ticket) => {
              const lastMessage = ticket.messages && ticket.messages.length > 0 
                ? ticket.messages[ticket.messages.length - 1] 
                : null;
              const unreadCount = ticket.messages ? ticket.messages.filter(m => m.sender === 'admin').length : 0;

              return (
                <div 
                  key={ticket.id} 
                  className="p-4 bg-black/30 rounded-lg border border-white/10 hover:border-red-500/50 cursor-pointer transition-all"
                  onClick={() => setSelectedTicket(ticket)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-red-500" />
                        <p className="font-semibold">{ticket.subject}</p>
                      </div>
                      {lastMessage && (
                        <p className="text-sm text-gray-400 mt-1 truncate">
                          {lastMessage.sender === 'user' ? 'Siz: ' : 'Admin: '}{lastMessage.message}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {getStatusBadge(ticket.status)}
                      {ticket.messages && ticket.messages.length > 1 && (
                        <Badge className="bg-red-500/20 text-red-500 text-xs">
                          {ticket.messages.length} mesaj
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">
                    {new Date(ticket.created_at).toLocaleString('tr-TR')}
                  </p>
                </div>
              );
            })}
            {tickets.length === 0 && (
              <p className="text-center py-8 text-gray-400">Henüz destek talebiniz yok</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Chat Modal */}
      <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
        <DialogContent className="bg-black border border-white/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{selectedTicket?.subject}</DialogTitle>
            <p className="text-sm text-gray-400">
              Oluşturulma: {selectedTicket && new Date(selectedTicket.created_at).toLocaleString('tr-TR')}
            </p>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {/* Chat Messages */}
            <div className="bg-black/30 rounded-lg p-4 max-h-96 overflow-y-auto space-y-3">
              {selectedTicket?.messages?.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] p-3 rounded-lg ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-green-600 text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold">
                        {msg.sender === 'user' ? 'Siz' : 'Admin'}
                      </span>
                      <span className="text-xs opacity-70">
                        {new Date(msg.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-sm">{msg.message}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Reply Input */}
            {selectedTicket?.status === 'open' && (
              <div className="flex gap-2">
                <Input
                  placeholder="Mesajınızı yazın..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="bg-white/5 border-white/20 text-white"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      replyToTicket();
                    }
                  }}
                />
                <Button
                  onClick={replyToTicket}
                  disabled={loading}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SupportTab;