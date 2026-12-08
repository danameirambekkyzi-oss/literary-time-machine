import { Link } from 'react-router-dom';
import { useTitle } from '../lib/hooks';

export default function NotFound() {
  useTitle('Страница не найдена');
  return (
    <div className="page container center" style={{ padding: '100px 20px' }}>
      <div className="eyebrow" style={{ justifyContent: 'center' }}>Ошибка 404</div>
      <h1>Эта страница затерялась во времени</h1>
      <p className="lead">Машина времени не нашла такой эпохи. Возможно, ссылка устарела.</p>
      <div className="chips" style={{ justifyContent: 'center', marginTop: 24 }}>
        <Link to="/" className="btn btn-gold">⌂ На главную</Link>
        <Link to="/heroes" className="btn">Ожившие герои</Link>
      </div>
    </div>
  );
}
