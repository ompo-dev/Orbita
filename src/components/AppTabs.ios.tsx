import { useWindowDimensions } from 'react-native';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useApp } from '@/store/store';
import { useColors } from '@/hooks/use-colors';
const { Label, Icon } = NativeTabs.Trigger;
export default function AppTabs() {
  const hidden = useApp((s) => !!s.focus);
  const c = useColors();
  const { height } = useWindowDimensions();
  const contentStyle = { minHeight: height, backgroundColor: c.background };
  return (
    <NativeTabs hidden={hidden} tintColor={c.accent} disableTransparentOnScrollEdge>
      <NativeTabs.Trigger name="index" contentStyle={contentStyle} disableAutomaticContentInsets>
        <Label>Círculos</Label>
        <Icon sf="mappin.circle.fill" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="direcao" contentStyle={contentStyle} disableAutomaticContentInsets>
        <Label>Direção</Label>
        <Icon sf="car.fill" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="protecao" contentStyle={contentStyle} disableAutomaticContentInsets>
        <Label>Proteção</Label>
        <Icon sf="checkmark.shield" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="plano" contentStyle={contentStyle} disableAutomaticContentInsets>
        <Label>Assinatura</Label>
        <Icon sf="star.square" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
