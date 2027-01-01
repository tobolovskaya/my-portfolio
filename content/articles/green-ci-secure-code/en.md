# Green CI Does Not Mean Secure Code

*What I learned while securing my own IT projects*

I am starting 2027 with a lesson that changed how I think about security: every automated check can pass, while a system still has weaknesses.

## When tests do not tell the whole story

In my portfolio at tobolovska.no, I implemented GitHub Actions, Gitleaks, npm audit, Dependabot and Playwright. The latest CI run on January 1, 2027, reported 123 passed Playwright tests and three skipped tests. The entire Git history is scanned for secrets, and I review changes before merging.

Yet the website's statement about visitor analytics did not match its actual implementation. None of the tests checked whether those claims were accurate. It took a manual review and two separate pull requests to correct the issue.

Gitleaks also identified three old matches in the Git history. The scanner identified patterns, but I had to assess their context and document each exception. A clean scan does not guarantee that every secret has been detected.

## Securing cloud infrastructure

In my Terraform project, I configured private subnets for EKS worker nodes and prevented public IP assignment. Jenkins and Argo CD use ClusterIP by default. When LoadBalancers are enabled, they are internal by default and require restricted CIDR ranges. Broad ranges such as 0.0.0.0/0 and ::/0 are rejected.

CI for PR #32 reported 22 passed Terraform tests using mocked providers. These tests verify the properties they are designed to check, not a live AWS production environment.

Not everything is resolved. The Argo CD configuration still uses --insecure, and TLS remains a documented follow-up requirement before real-world use.

## AI agents also need security boundaries

In secure-youtube-agent, I implemented controls for least privilege, prompt injection, supply chain integrity and human approval. The agent can prepare content, but it must not publish automatically. Security CI confirmed 30 passed tests with synthetic data. This demonstrates that the tested controls behave as expected under those conditions, not that all possible attacks are covered.

## What I will take forward

Automated checks are an important layer of defence. They cannot replace risk assessment, manual code review or testing under realistic conditions.

**Green CI is a good signal. It is not a security guarantee.**

### Documentation and sources

- [Portfolio – CI on January 1, 2027](https://github.com/tobolovskaya/my-portfolio/actions/runs/53161010002)
- [Analytics README, PR #36](https://github.com/tobolovskaya/my-portfolio/pull/36) and [footer, PR #37](https://github.com/tobolovskaya/my-portfolio/pull/37)
- [Terraform: LoadBalancer, PR #31](https://github.com/tobolovskaya/aws-eks-terraform-platform/pull/31) and [private nodes, PR #32](https://github.com/tobolovskaya/aws-eks-terraform-platform/pull/32)
- [Terraform CI – 22 tests](https://github.com/tobolovskaya/aws-eks-terraform-platform/actions/runs/52956861040)
- [secure-youtube-agent – Security CI](https://github.com/tobolovskaya/secure-youtube-agent/actions/runs/52398849820)
