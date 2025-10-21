import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { API, getAuthHeaders } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Send, MessageCircle } from 'lucide-react';

const AdminSupportTab = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');

  useEffect(() => {
    loadTickets();
    const interval = setInterval(loadTickets, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadTickets = async () => {
    try {
      const response = await axios.get(`${API}/admin/support-tickets`, { headers: getAuthHeaders() });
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

  const replyTicket = async () => {
    if (!replyMessage.trim()) {
      toast.error('Yanıt yazın');
      return;
    }

    setLoading(true);
    try {
      await axios.post(
        `${API}/admin/support-tickets/${selectedTicket.id}/reply`,
        { message: replyMessage },
        { headers: getAuthHeaders() }
      );
      toast.success('Yanıt gönderildi');
      setReplyMessage('');
      loadTickets();
    } catch (error) {
      toast.error('Yanıt gönderilemedi');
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
    <div>
      <div className="space-y-4">
        {tickets.map((ticket) => {
          const lastMessage = ticket.messages && ticket.messages.length > 0 
            ? ticket.messages[ticket.messages.length - 1] 
            : null;

          return (
            <Card 
              key={ticket.id} 
              className="bg-white/5 border-white/10 text-white hover:border-red-500/50 cursor-pointer transition-all"
              onClick={() => setSelectedTicket(ticket)}
            >
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="w-5 h-5 text-red-500" />
                      <CardTitle className="text-lg">{ticket.subject}</CardTitle>
                    </div>
                    <p className="text-sm text-gray-400 mt-1">
                      Kullanıcı: {ticket.user_email} (ID: {ticket.user_id})
                    </p>
                    {lastMessage && (
                      <p className="text-sm text-gray-500 mt-2 truncate">
                        {lastMessage.sender === 'admin' ? 'Siz: ' : 'Kullanıcı: '}{lastMessage.message}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {getStatusBadge(ticket.status)}
                    {ticket.messages && ticket.messages.length > 0 && (
                      <Badge className="bg-blue-500/20 text-blue-500 text-xs">
                        {ticket.messages.length} mesaj
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(ticket.created_at).toLocaleString('tr-TR')}
                </p>
              </CardHeader>
            </Card>
          );
        })}
        {tickets.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            Destek talebi yok
          </div>
        )}
      </div>

      {/* Chat Modal */}
      <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
        <DialogContent className="bg-black border border-white/20 text-white max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{selectedTicket?.subject}</DialogTitle>
            <div className="text-sm text-gray-400 space-y-1">
              <p>Kullanıcı: {selectedTicket?.user_email}</p>
              <p>Oluşturulma: {selectedTicket && new Date(selectedTicket.created_at).toLocaleString('tr-TR')}</p>
            </div>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {/* Chat Messages */}
            <div className="bg-black/30 rounded-lg p-4 max-h-[500px] overflow-y-auto space-y-3">
              {selectedTicket?.messages?.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] p-3 rounded-lg ${
                      msg.sender === 'admin'
                        ? 'bg-green-600 text-white'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold">
                        {msg.sender === 'admin' ? 'Siz (Admin)' : 'Kullanıcı'}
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
                  placeholder="Yanıtınızı yazın..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="bg-white/5 border-white/20 text-white"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      replyTicket();
                    }
                  }}
                />
                <Button
                  onClick={replyTicket}
                  disabled={loading}
                  className="bg-green-600 hover:bg-green-700"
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

export default AdminSupportTab;