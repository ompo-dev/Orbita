import { Page, Card, Row, T, Label, Button, useColors, Icon, row } from '@/components/ui';
import { View } from 'react-native';
import { useApp, notice, update } from '@/store/store';
import { historyDays } from '@/domains/model';
export default function SubscriptionScreen() {
  const c = useColors(),
    s = useApp((s) => s.data);
  return (
    <Page title="Assinatura" sub="Simule os planos sem compras ou cobranças.">
      {(['Grátis', 'Silver', 'Gold'] as const).map((plan, i) => (
        <Card
          key={plan}
          style={{
            padding: 19,
            gap: 12,
            borderColor: plan === s.plan ? c.accent : c.border,
            borderWidth: plan === s.plan ? 2 : 1,
          }}
        >
          <View style={[row, { gap: 9 }]}>
            <Icon name="star" size={26} color={['#8390a5', '#7a82a7', '#e09922'][i]} />
            <T variant="heading">{plan}</T>
            {plan === s.plan && (
              <T variant="label" color={c.accent}>
                ATUAL
              </T>
            )}
          </View>
          <T variant="secondary">
            {historyDays[plan]} dias de histórico ·{' '}
            {['2 locais com alertas', '5 locais com alertas', 'Locais ilimitados'][i]}
          </T>
          <T variant="secondary">
            {
              [
                'Resumo da família',
                'Relatórios por pessoa',
                'Relatórios por pessoa e acesso a todos os percursos',
              ][i]
            }
          </T>
          {plan !== s.plan && (
            <Button
              secondary
              title={'Testar ' + plan}
              onPress={() => {
                if (update({ plan })) notice('Plano de teste alterado');
              }}
            />
          )}
        </Card>
      ))}
      <T variant="caption">Mudar de plano preserva os dados locais e altera os limites da demonstração.</T>
    </Page>
  );
}
