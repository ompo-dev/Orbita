import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useApp } from '@/store/store';
import { useColors } from '@/hooks/use-colors';
const { Label, Icon } = NativeTabs.Trigger;
export default function AppTabs() {
  const hidden = useApp((s) => !!s.focus);
  const c = useColors();
  return (
    <NativeTabs hidden={hidden} tintColor={c.accent} disableTransparentOnScrollEdge>
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets>
        <Label>Círculos</Label>
        <Icon sf="mappin.circle.fill" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="direcao" disableAutomaticContentInsets>
        <Label>Direção</Label>
        <Icon sf="car.fill" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="protecao" disableAutomaticContentInsets>
        <Label>Proteção</Label>
        <Icon sf="checkmark.shield" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="plano" disableAutomaticContentInsets>
        <Label>Assinatura</Label>
        <Icon sf="star.square" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
