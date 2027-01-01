# Grønn CI betyr ikke sikker kode

*Hva jeg lærte da jeg sikret mine egne IT-prosjekter*

Jeg starter 2027 med en erfaring som har endret hvordan jeg tenker om sikkerhet: Alle automatiserte kontroller kan være grønne, samtidig som et system fortsatt har svakheter.

## Da testene ikke fortalte hele historien

I min egen portefølje på tobolovska.no har jeg bygget inn GitHub Actions, Gitleaks, npm audit, Dependabot og Playwright. Den siste CI-kjøringen 1. januar 2027 hadde 123 beståtte Playwright-tester og tre hoppet over. Git-historikken skannes for hemmeligheter, og jeg godkjenner endringer før merge.

Likevel stemte ikke teksten om besøksstatistikk på nettsiden med den faktiske implementeringen. Ingen av testene sjekket denne sammenhengen. Det krevde en manuell gjennomgang og to separate pull requests.

Gitleaks fant også tre gamle treff i Git-historikken. Skanneren fant mønstrene, men jeg måtte vurdere konteksten og dokumentere hvert unntak. En grønn skanning er ikke en garanti for at alle hemmeligheter er oppdaget.

## Sikkerhet i skyinfrastruktur

I Terraform-prosjektet mitt har jeg blant annet innført private subnett for EKS-arbeidsnoder og en konfigurasjon som hindrer offentlig IP. Jenkins og Argo CD bruker ClusterIP som standard. Når LoadBalancere aktiveres, er de interne som standard og krever avgrensede CIDR-er. Brede områder som 0.0.0.0/0 og ::/0 blir avvist.

CI for PR #32 viste 22 beståtte Terraform-tester med mockede providere. Testene bekrefter de egenskapene de er skrevet for å kontrollere, men de verifiserer ikke et faktisk AWS-produksjonsmiljø.

Ikke alt er løst: Argo CD-konfigurasjonen bruker fortsatt --insecure. TLS er et dokumentert oppfølgingspunkt før reell bruk.

## AI-agenter trenger sikkerhetsgrenser

I secure-youtube-agent har jeg lagt inn kontroller for minste privilegium, prompt injection, leverandørkjeden og menneskelig godkjenning. Agenten skal kunne forberede innhold, men ikke publisere automatisk. Security CI bekreftet 30 beståtte tester med syntetiske data. Det viser at de testede kontrollene virker under disse forutsetningene, ikke at alle former for angrep er dekket.

## Hva jeg tar med meg videre

Automatiserte kontroller er et viktig sikkerhetslag. De erstatter ikke risikovurdering, manuell kodegjennomgang eller testing under realistiske forhold.

**Grønn CI er et godt signal. Ikke en sikkerhetsgaranti.**

### Dokumentasjon og kilder

- [Portfolio – CI 1. januar 2027](https://github.com/tobolovskaya/my-portfolio/actions/runs/53161010002)
- [README om besøksstatistikk, PR #36](https://github.com/tobolovskaya/my-portfolio/pull/36) og [footer, PR #37](https://github.com/tobolovskaya/my-portfolio/pull/37)
- [Terraform: LoadBalancer, PR #31](https://github.com/tobolovskaya/aws-eks-terraform-platform/pull/31) og [private noder, PR #32](https://github.com/tobolovskaya/aws-eks-terraform-platform/pull/32)
- [Terraform CI – 22 tester](https://github.com/tobolovskaya/aws-eks-terraform-platform/actions/runs/52956861040)
- [secure-youtube-agent – Security CI](https://github.com/tobolovskaya/secure-youtube-agent/actions/runs/52398849820)
