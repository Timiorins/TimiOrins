import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import env from "dotenv";

const app = express();
const port = 3000;
env.config();


const db = new pg.Client({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
});
db.connect(); 

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let books= [];

// reminder. call the book cover Api

app.get("/", async (req, res)=>{
    const sort = req.query.sort || 'title' // default sort
        let orderBy;
        switch (sort) {
            case 'title':
              orderBy = 'title ASC';
              break;
            case 'date':
              orderBy = 'record_date DESC';
              break;
            case 'rating':
              orderBy = 'rating DESC'; 
              break;
            default:
              orderBy = 'title ASC';
          }
    try{
        const pad = (n) => n.toString().padStart(2, '0');

        const formatDate = (dateObj) => {
          return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())} `;
        };

        const result = await db.query(`SELECT * FROM books ORDER BY ${orderBy}`);
        const books = result.rows.map(book => ({
            ...book,
            record_date: formatDate(new Date(book.record_date))  // ✅ format before sending
          }));
        res.render("index.ejs",{ 
            listBooks: books, sort
        }); 
    } catch (err) {
        console.log(err);
        res.status(500).send("Database error");
      }
});



app.get("/new", (req, res)=>{
    res.render("modification.ejs", {
        heading: "New Book",
        submit: "Add Book",
        book: null,
    });
});


app.post("/adds", async (req, res)=>{
    const isbn = req.body.newIsbn;
    const title = req.body.newTitle;
    const rating = req.body.newRating;
    const reviews = req.body.newReviews;

    try {
        await db.query("INSERT INTO books (isbn, title, rating, reviews) VALUES ($1, $2, $3, $4)", 
            [isbn, title, rating, reviews]);
        res.redirect("/");
    }   catch (err) {
        console.log(err);
    };
});



app.post("/edit", async (req, res)=>{
    const id = req.body.updatedBookId;
    const isbn = req.body.updatedBookIsbn;
    const title = req.body.updatedBookTitle;
    const rating = req.body.updatedBookRating;
    const reviews = req.body.updatedBookReviews;

    try{
        await db.query("UPDATE books SET isbn = ($1), title = ($2), rating = ($3), reviews = ($4) WHERE id = ($5)", 
            [isbn, title, rating, reviews,id]);
            res.redirect("/");
    }   catch(err){
            console.log(err);
    };
});


app.get("/edit/:id", async(req, res)=>{
    const bookId = req.params.id;

    try{
        const result = await db.query('SELECT * FROM books WHERE id =$1', [bookId]);
        const book = result.rows[0];
        res.render("modification.ejs", {
            book:book,
            heading: "Edit Book",
            submit: 'Update Book',
        });
    } catch(err){
        console.error(err)
        res.status(500).send('server error')
    };
});


app.get("/delete/:id", async (req, res)=>{
    const bookId = req.params.id;

    try {
        await db.query("DELETE FROM books WHERE id = $1", [bookId]);
        res.redirect("/");
    } catch (err) {
        console.log(err);
    };
});



app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
  