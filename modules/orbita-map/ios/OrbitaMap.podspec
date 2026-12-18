Pod::Spec.new do |s|
  s.name = 'OrbitaMap'
  s.version = '1.0.0'
  s.summary = 'Geographic circle map for Orbita'
  s.description = 'MapKit, animated member controls and a SceneKit globe.'
  s.author = 'ompo-dev'
  s.license = 'MIT'
  s.homepage = 'https://github.com/ompo-dev/Orbita'
  s.platforms = { :ios => '16.4' }
  s.source = { git: 'https://github.com/ompo-dev/Orbita.git' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'MapKit', 'SceneKit', 'UIKit', 'CoreLocation'
  s.swift_version = '5.0'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end
