import { View } from 'react-native';
import { Page, Card, Row, T, Label, Button, useColors, Mark, middle } from '@/components/ui';
import { useApp, open, edit } from '@/store/store';
import { active, own, titleFor } from '@/domains/model';
export default function ProtectionScreen() {
  const s = useApp((s) => s.data),
    g = own(s),
    c = useColors();
  return (
    <Page title="Proteção" sub={active(s).title + ' · Simulação local'}>
      <Card style={{ paddingVertical: 24, gap: 16 }}>
        <View style={[middle, { gap: 10 }]}>
          <Mark name="sos" color={c.danger} size={78} />
          <T variant="heading">Ajuda SOS</T>
          <T variant="secondary" style={{ textAlign: 'center' }}>
            Teste o alerta e a contagem regressiva. Ninguém será avisado, incluindo serviços de emergência.
          </T>
        </View>
        <Button
          danger
          title={g.contact ? 'Simular SOS' : 'Configurar SOS'}
          onPress={() => open(g.contact ? 'countdown' : 'sos')}
        />
      </Card>
      <Label>Contatos e alertas</Label>
      <Card>
        <Row
          name="person"
          title="Contato de emergência"
          sub={g.contact ? titleFor(g.contact, s) : 'Escolher contato'}
          action={() => open('sos')}
        />
        <Row name="bell" title="Notificações inteligentes" action={() => open('notify')} />
        <Row
          name="car"
          title="Alerta de acidente"
          sub="Simulador de eventos de direção"
          action={() => open('crash')}
        />
      </Card>
      <Label>Minha localização</Label>
      <Card>
        <Row
          name="navigation"
          title="Compartilhar no círculo"
          sub="Usa apenas uma posição fictícia"
          toggle={[!g.pause, (v) => edit({ pause: !v, bubbleUntil: 0 })]}
        />
        <Row
          name="bubble"
          title="Bolha de privacidade"
          sub={g.bubbleUntil > Date.now() ? 'Localização aproximada' : 'Escolha uma duração'}
          action={() => open('privacy')}
        />
        <Row name="flag" title="Fazer check-in" action={() => open('checkin')} />
      </Card>
    </Page>
  );
}
