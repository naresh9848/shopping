import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CachedOutlinedIcon from '@mui/icons-material/CachedOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import { useStoreSettings } from '@/hooks/useStore';
import EmptyState from '@/components/common/EmptyState';
import BrandMark from '@/components/common/BrandMark';
import PageContainer from '@/components/layout/PageContainer';

type InfoSlug = 'about' | 'contact' | 'privacy' | 'terms' | 'return-policy' | 'shipping' | 'faq';

const PAGE_TITLES: Record<InfoSlug, { title: string; eyebrow: string }> = {
  about: { title: 'About VV Boutique', eyebrow: 'Our story' },
  contact: { title: 'Contact us', eyebrow: 'We are here to help' },
  privacy: { title: 'Privacy policy', eyebrow: 'Your data, protected' },
  terms: { title: 'Terms of service', eyebrow: 'The ground rules' },
  'return-policy': { title: 'Returns & refund policy', eyebrow: 'Easy, transparent returns' },
  shipping: { title: 'Shipping policy', eyebrow: 'How your orders travel' },
  faq: { title: 'Frequently asked questions', eyebrow: 'Quick answers' },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box component="section" sx={{ mb: 3.5 }}>
      <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1 }}>
        {title}
      </Typography>
      <Box sx={{ color: 'text.secondary', '& p': { typography: 'body2', mb: 1.25, lineHeight: 1.75 }, '& li': { typography: 'body2', mb: 0.75, lineHeight: 1.7 } }}>
        {children}
      </Box>
    </Box>
  );
}

function AboutContent() {
  const settings = useStoreSettings();
  return (
    <>
      <Section title="Shopping made simple, honest and delightful">
        <p>
          {settings.storeName} started with a simple belief: shopping online should feel effortless, transparent and
          enjoyable. Today we bring together handpicked sarees, chudidars, lehengas, kurtis and contemporary
          womenswear in one carefully curated boutique — with honest prices, genuine craftsmanship and delivery you
          can count on.
        </p>
        <p>
          Every product in our catalogue is hand-picked by our team. We work directly with trusted brands and makers so
          that you get the right quality at the right price, backed by secure payments, fast shipping and a no-drama
          returns process.
        </p>
      </Section>
      <Section title="What we stand for">
        <ul>
          <li><strong>Customers first</strong> — real support from real people, every day of the week.</li>
          <li><strong>Genuine products only</strong> — sourced from verified brands and suppliers.</li>
          <li><strong>Fair, all-inclusive pricing</strong> — taxes and delivery charges shown upfront, no surprises.</li>
          <li><strong>Easy returns</strong> — {settings.returnWindowDays}-day returns with doorstep pickup.</li>
          <li><strong>Secure by design</strong> — encrypted payments and rigorous protection of your personal data.</li>
        </ul>
      </Section>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' }, mb: 2 }}>
        {[
          { icon: <VerifiedUserOutlinedIcon />, value: '100%', label: 'Genuine products' },
          { icon: <LocalShippingOutlinedIcon />, value: 'Free', label: 'Delivery above ₹499' },
          { icon: <CachedOutlinedIcon />, value: `${settings.returnWindowDays} days`, label: 'Easy returns window' },
        ].map((item) => (
          <Paper key={item.label} variant="outlined" sx={{ p: 2.5, textAlign: 'center', borderRadius: 3 }}>
            <Box sx={{ color: 'primary.main', mb: 0.5 }}>{item.icon}</Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>{item.value}</Typography>
            <Typography variant="body2" color="text.secondary">{item.label}</Typography>
          </Paper>
        ))}
      </Box>
    </>
  );
}

function ContactContent() {
  const settings = useStoreSettings();
  return (
    <>
      <Section title="We would love to hear from you">
        <p>
          Have a question about an order, a product, a return or a partnership? Our customer care team usually replies
          within one business day. For order-specific queries, please keep your order number handy.
        </p>
      </Section>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' }, mb: 3.5 }}>
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
          <MailOutlineIcon color="primary" sx={{ mb: 1 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Email us</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>For orders, returns and general queries</Typography>
          <Typography component="a" href={`mailto:${settings.supportEmail ?? 'support@vvboutique.local'}`} variant="body2" sx={{ fontWeight: 700, color: 'primary.main', wordBreak: 'break-word' }}>
            {settings.supportEmail ?? 'support@vvboutique.local'}
          </Typography>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
          <PhoneOutlinedIcon color="primary" sx={{ mb: 1 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Call us</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Mon–Sat, 9:00 AM – 8:00 PM IST</Typography>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>{settings.supportPhone ?? '+91 90000 00000'}</Typography>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
          <LocationOnOutlinedIcon color="primary" sx={{ mb: 1 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Registered office</Typography>
          <Typography variant="body2" color="text.secondary">
            {settings.storeAddress ?? 'VV Boutique Retail Pvt. Ltd., Bengaluru, Karnataka, India'}
          </Typography>
        </Paper>
      </Box>
      <Section title="Faster answers">
        <p>
          Many common questions about delivery timelines, returns, refunds and payments are answered on our{' '}
          <a href="/page/faq">FAQ</a> page. You can also track any order live from your account.
        </p>
      </Section>
    </>
  );
}

function ReturnPolicyContent() {
  const settings = useStoreSettings();
  return (
    <>
      <Section title="Our returns promise">
        <p>
          We want you to love everything you buy from {settings.storeName}. If something is not right, you can request a
          return within <strong>{settings.returnWindowDays} days</strong> of delivery for most products. Once approved,
          we arrange a free pickup from your address and refund the amount to your original payment method.
        </p>
      </Section>
      <Section title="What can be returned?">
        <ul>
          <li>Items that arrive damaged, defective or not as described.</li>
          <li>Wrong item, wrong size or wrong colour delivered.</li>
          <li>Items missing from your parcel.</li>
          <li>Unused products in their original packaging with all tags and accessories intact.</li>
        </ul>
      </Section>
      <Section title="What cannot be returned?">
        <ul>
          <li>Products marked as non-returnable on the product page.</li>
          <li>Items that have been used, washed, altered or damaged after delivery.</li>
          <li>Return requests raised after the {settings.returnWindowDays}-day window has closed.</li>
          <li>Innerwear, cosmetics that have been opened, and personal care items, for hygiene reasons.</li>
        </ul>
      </Section>
      <Section title="How a return works">
        <ol>
          <li>Open <strong>My orders</strong>, choose the delivered order and click <strong>Request return</strong>.</li>
          <li>Pick a reason and describe the issue. You can withdraw the request before it is approved.</li>
          <li>Our team reviews the request, usually within 24 hours, and approves or rejects it.</li>
          <li>Once approved, a courier picks up the item. After quality check the item is marked as received.</li>
          <li>A refund is initiated to your original payment method and typically reflects in 5–7 business days.</li>
        </ol>
      </Section>
      <Section title="Refund timelines">
        <ul>
          <li><strong>UPI / Cards / Net banking / Wallets:</strong> 5–7 business days after refund initiation.</li>
          <li><strong>Cash on delivery:</strong> refunded via bank transfer to the account details shared with support.</li>
          <li>You can follow every step of your return and refund from the order details page.</li>
        </ul>
      </Section>
    </>
  );
}

function ShippingContent() {
  const settings = useStoreSettings();
  return (
    <>
      <Section title="Delivery options">
        <p>
          We offer standard and expedited delivery across India. Delivery charges, if any, are calculated at checkout
          based on your address and chosen shipping method. Orders above ₹499 qualify for free standard delivery.
        </p>
      </Section>
      <Section title="Dispatch and delivery times">
        <ul>
          <li>Orders are usually processed and handed to our courier partner within 24–48 hours of confirmation.</li>
          <li>Metros typically receive orders in 2–3 days; other serviceable areas in 3–7 days.</li>
          <li>You receive tracking details on the order page and by notification as soon as your parcel ships.</li>
          <li>Delays due to weather, festivals or local restrictions are rare but possible; we keep you informed.</li>
        </ul>
      </Section>
      <Section title="Cash on delivery">
        <p>
          Pay in cash or UPI when your order arrives. Please keep the exact amount ready. If delivery is not possible, our
          partner will attempt to reschedule before the parcel is returned to us.
        </p>
      </Section>
      <Section title="Returns window">
        <p>
          The return window is {settings.returnWindowDays} days from the date of delivery. See our{' '}
          <a href="/page/return-policy">return &amp; refund policy</a> for full details.
        </p>
      </Section>
    </>
  );
}

function PrivacyContent() {
  return (
    <>
      <Section title="Information we collect">
        <p>
          We collect the information you provide when you create an account, place an order or contact support — such as
          your name, email address, phone number, delivery addresses and order history. Payment details are handled
          directly by our PCI-DSS compliant payment gateway; we do not store your full card numbers.
        </p>
      </Section>
      <Section title="How we use your information">
        <ul>
          <li>To create and manage your account and process your orders.</li>
          <li>To deliver orders, communicate order updates and handle returns and refunds.</li>
          <li>To prevent fraud, secure our platform and comply with legal obligations.</li>
          <li>To send offers and updates only when you have opted in — you can change preferences anytime in your profile.</li>
        </ul>
      </Section>
      <Section title="How we protect your data">
        <p>
          Passwords are stored using strong BCrypt hashing, sessions use short-lived signed tokens with rotating refresh
          tokens, and all traffic is encrypted in transit. Access to customer data is restricted to authorised personnel
          and every sensitive administrative action is audited.
        </p>
      </Section>
      <Section title="Cookies and your choices">
        <p>
          We use essential browser storage to keep you signed in and remember your cart. You can request a copy of your
          data, correct it or ask for your account to be closed by contacting our support team.
        </p>
      </Section>
    </>
  );
}

function TermsContent() {
  return (
    <>
      <Section title="Acceptance of terms">
        <p>
          By accessing or using {`VV Boutique`} you agree to these Terms of Service and our Privacy Policy. If you do not
          agree, please do not use the platform.
        </p>
      </Section>
      <Section title="Your account">
        <ul>
          <li>You must provide accurate, current information when creating an account.</li>
          <li>You are responsible for keeping your password confidential and for activity under your account.</li>
          <li>We may suspend or close accounts that violate these terms or engage in fraudulent activity.</li>
        </ul>
      </Section>
      <Section title="Orders, pricing and payment">
        <ul>
          <li>All prices are listed in Indian Rupees and include applicable taxes as shown at checkout.</li>
          <li>An order is confirmed only after successful payment (or for cash on delivery, after order confirmation).</li>
          <li>In case of pricing errors or stock unavailability, we may cancel the order and issue a full refund.</li>
          <li>Coupons are subject to their individual terms, validity and usage limits.</li>
        </ul>
      </Section>
      <Section title="Shipping, returns and refunds">
        <p>
          Delivery, returns and refunds are governed by our Shipping Policy and Return &amp; Refund Policy available on
          this website.
        </p>
      </Section>
      <Section title="Limitation of liability">
        <p>
          The platform is provided on an &ldquo;as is&rdquo; basis. To the maximum extent permitted by law, our liability
          for any claim arising out of your use of the platform is limited to the amount paid for the relevant order.
        </p>
      </Section>
      <Section title="Governing law">
        <p>These terms are governed by the laws of India, and disputes are subject to the exclusive jurisdiction of the courts of Bengaluru, Karnataka.</p>
      </Section>
    </>
  );
}

function FaqContent() {
  const settings = useStoreSettings();
  const faqs = [
    {
      q: 'How do I track my order?',
      a: 'Sign in, open My orders and select Track on the order. You will see the latest shipment status, tracking number and a full timeline of events.',
    },
    {
      q: 'What payment methods do you accept?',
      a: 'We accept UPI, credit and debit cards, net banking, wallets and cash on delivery on eligible orders. Online payments are processed securely by Razorpay.',
    },
    {
      q: 'How do I use a coupon?',
      a: 'Enter the coupon code on the checkout page and click Apply. The discount is validated instantly and reflected in your total before you pay.',
    },
    {
      q: 'What if my payment fails but money is deducted?',
      a: 'Failed payments are automatically reconciled. If money was debited and the order was not confirmed, it is refunded by your bank within 5–7 business days.',
    },
    {
      q: 'Can I cancel my order?',
      a: 'Yes — you can cancel while the order is pending, confirmed or processing from the order details page. After shipping, you can request a return once it is delivered.',
    },
    {
      q: `How do returns work?`,
      a: `Request a return within ${settings.returnWindowDays} days of delivery from the order page. Once approved and picked up, your refund is initiated to the original payment method.`,
    },
    {
      q: 'Do I need an account to place an order?',
      a: 'You can add items to a guest cart, but you need to sign in to place an order so we can link it to your account for tracking and returns.',
    },
  ];
  return (
    <>
      <Section title="Common questions">
        <p>Find quick answers about orders, payments, delivery and returns.</p>
      </Section>
      <Box>
        {faqs.map((item) => (
          <Accordion key={item.q} disableGutters elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider', '&::before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{item.q}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>{item.a}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>
      <Paper sx={{ p: 2.5, mt: 3, borderRadius: 3, bgcolor: 'subtle' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>Still need help?</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Email {settings.supportEmail ?? 'support@vvboutique.local'} or call {settings.supportPhone ?? '+91 90000 00000'}.
        </Typography>
        <Button component={RouterLink} to="/page/contact" variant="outlined" size="small">Contact support</Button>
      </Paper>
    </>
  );
}

export default function InfoPage() {
  const { slug } = useParams<{ slug: string }>();
  const settings = useStoreSettings();
  const meta = slug && slug in PAGE_TITLES ? PAGE_TITLES[slug as InfoSlug] : null;

  if (!meta) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <EmptyState
          icon={<BrandMark size={44} title={null} />}
          title="Page not found"
          description="The information page you are looking for does not exist."
          actionLabel="Back to home"
          actionTo="/"
        />
      </Container>
    );
  }

  const content =
    slug === 'about' ? <AboutContent /> : slug === 'contact' ? <ContactContent /> : slug === 'privacy' ? <PrivacyContent /> : slug === 'terms' ? <TermsContent /> : slug === 'return-policy' ? <ReturnPolicyContent /> : slug === 'shipping' ? <ShippingContent /> : <FaqContent />;

  const quickLinks: { label: string; to: string }[] = [
    { label: 'About us', to: '/page/about' },
    { label: 'Contact', to: '/page/contact' },
    { label: 'Shipping', to: '/page/shipping' },
    { label: 'Returns', to: '/page/return-policy' },
    { label: 'FAQ', to: '/page/faq' },
    { label: 'Privacy', to: '/page/privacy' },
    { label: 'Terms', to: '/page/terms' },
  ];

  return (
    <PageContainer sx={{ py: { xs: 4, md: 6 } }}>
      <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 250px' }, alignItems: 'start' }}>
        <Box>
          <Chip label={meta.eyebrow} color="primary" variant="outlined" size="small" sx={{ mb: 1.5, fontWeight: 700 }} />
          <Typography variant="h3" component="h1" sx={{ fontWeight: 800, fontSize: { xs: '1.9rem', md: '2.5rem' }, mb: 3 }}>
            {meta.title}
          </Typography>
          <Paper sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 4 }}>
            {content}
            <Divider sx={{ my: 2 }} />
            <Typography variant="caption" color="text.secondary">
              Last updated {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} · {settings.storeName}
            </Typography>
          </Paper>
        </Box>

        <Paper sx={{ p: 2.25, position: { md: 'sticky' }, top: 140, display: { xs: 'none', md: 'block' } }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
            Information
          </Typography>
          <Stack spacing={0.5}>
            {quickLinks.map((link) => (
              <Button
                key={link.to}
                component={RouterLink}
                to={link.to}
                size="small"
                variant={link.to === `/page/${slug}` ? 'contained' : 'text'}
                sx={{ justifyContent: 'flex-start' }}
              >
                {link.label}
              </Button>
            ))}
          </Stack>
        </Paper>
      </Box>
    </PageContainer>
  );
}
