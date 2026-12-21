import useScrollReveal from '../../hooks/useScrollReveal';

export default function ScrollReveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const { ref, visible } = useScrollReveal();
  const delayClass = delay > 0 ? `reveal-delay-${delay}` : '';
  return (
    <Tag
      ref={ref}
      className={['reveal', visible && 'is-visible', delayClass, className].filter(Boolean).join(' ')}
    >
      {children}
    </Tag>
  );
}
