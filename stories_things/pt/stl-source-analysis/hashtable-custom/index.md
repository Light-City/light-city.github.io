# STL implementação manual de tabela hash

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/pt/stl-source-analysis/hashtable-custom/) · 2026-10-12

## 0. Introdução


Objetivo: implementar manualmente uma tabela hash, construída com o método de encadeamento (separate chaining), em que cada hash(key) corresponde a uma red-black tree.

Parece simples, mas dá para aprender muita coisa. Linguagem de implementação: C++.

Para reforçar as bases de algoritmos, abri um repositório no GitHub para completar a aplicação e a implementação dos fundamentos de algoritmos adiante; endereço:

> https://github.com/Light-City/algPratice

Também é possível clicar em "ler o original".

## 1. Versão simples da tabela hash


Encapsulamos a tabela hash em uma classe, completando a definição e a declaração da travessia, além da implementação do construtor e do destrutor:

```cpp
template<typename Key, typename Value>
class HashTable {
private:
    const static int upperTol = 3;
    const static int lowerTol = 1;
    const static int initCapacity = 1;
    map<Key, Value> **hashtable;
    int M;
    int size;
public:
    /**
     * 传参构造
     * @param M
     */
    HashTable(int M) : M(M), size(0) {
        // 这里的括号是为了初始化为0,这就可以不用写下面的代码,当然在后面add之类的操作,就不需要动态分配内存.
        // this->hashtable = new map<Key, Value> *[M]();
        this->hashtable = new map<Key, Value> *[M];
        for (int i = 0; i < M; i++) {
            this->hashtable[i] = new map<Key, Value>;
        }
    }

    /**
     * 默认构造
     */
    HashTable() {
        HashTable(initCapacity);
    }

    /**
     * 析构函数,释放内存
     */
    ~HashTable() {
        free(M);
    }
private:
    /**
     * 释放内存
     * @param M
     */
    void free(int M) {
        for (int i = 0; i < M; i++) {
            if (hashtable[i])
                delete hashtable[i];
        }
        delete[]hashtable;
    
};
```

Para a implementação da tabela hash, há uma função hash bastante importante; vamos primeiro definir a nossa:
```cpp
/**
* 哈希函数
* @param key
* @return
*/
int hashFunc(Key key) {
    std::hash<Key> h;
    return (h(key) & 0x7fffffff) % M;
}
```
Aqui, depois de obter o valor com o hash do std, fazemos um `&` com `0x7fffffff` para eliminar o sinal negativo do bit mais alto, tornando-o positivo, e então aplicamos o módulo por M.


Agora que temos tudo isso, vamos implementar as operações de inserir, remover, alterar e consultar.

> Operação de inserção

A camada subjacente usa uma red-black tree, e a inserção usa o método insert, completada com a construção de um pair.
Quando a key já existe, basta atualizar o valor; quanto à atualização, usar insert diretamente não funciona, como no teste abaixo:

```cpp
 map<string,int> m{{"a",1},{"b",2}};
for(auto i:m) cout<<i.first<<" "<<i.second<<" ";
cout<<endl;
m.insert({{"a",2}});
for(auto i:m) cout<<i.first<<" "<<i.second<<" ";
cout<<endl;
m["a"]=2;
for(auto i:m) cout<<i.first<<" "<<i.second<<" ";
cout<<endl;
```

Saída:
```cpp
a 1 b 2 
a 1 b 2 
a 2 b 2 
```
Portanto, para alterar o value correspondente a uma key, pode-se usar `[]`, ou então primeiro remover e depois inserir — é o método usado aqui.

```cpp
/**
* 添加新元素
* @param key
* @param value
*/
void add(Key key, Value value) {
    // 拉链法出来的map如果为空,就动态分配一个map,然后进行插入
    // 如果key不存在就看内存是否存在,不存在,就分配,存在就插入
    if (hashtable[hashFunc(key)] == NULL || hashtable[hashFunc(key)]->count(key) == 0) {
        if (hashtable[hashFunc(key)] == NULL)
            hashtable[hashFunc(key)] = new map<Key, Value>;
        hashtable[hashFunc(key)]->insert(make_pair(key, value));
        size++;
        if (size >= maxCapacity())
            resize(2 * M);
    } else {
        // 否则,修改value.
        hashtable[hashFunc(key)]->erase(key);
        hashtable[hashFunc(key)]->insert(make_pair(key, value));
    }
}
```
> Operação de remoção

Se a key existir, remove-a e faz size--; caso contrário, retorna um marcador de falha.
```cpp
/**
* 移除Key
* @param key
* @return 0 success -1 fail
*/
Value remove(Key key) {
    Value ret = -1;
    // 是否包含key,若包含key,则直接删除
    if (contains(key)) {
        hashtable[hashFunc(key)]->erase(key);
        size--;
    //            if (size == 0) delete hashtable[hashFunc(key)];       // 可以添加这行来动态减少内存
        ret = 0;
        // initCapacity 保证不会越界
        if (size < minCapacity() && M / 2 >= initCapacity) resize(M / 2);
    }
    return ret;
}
```
> Operação de alteração

Como mencionado antes, aqui vão direto o código.

```cpp
/**
* 重设value
* @param key
* @param value
*/
void set(Key key, Value value) {
    // key不存在
    if (!contains(key))
        hrow "key not exists!";
    // 修改value
    hashtable[hashFunc(key)]->erase(key);
    hashtable[hashFunc(key)]->insert(make_pair(key, value));
}
```

> Operação de consulta

Obtém o value correspondente à key.

```cpp
/**
* 获取key对应的value
* @param key
* @return
*/
Value get(Key key) {
    if (contains(key))
        return hashtable[hashFunc(key)]->at(key);
    return 0;
}
```

Por fim, as funções `contains` e `resize`, entre outras, ainda não foram apresentadas.

> A key existe ou não

Primeiro, a implementação da função contains, que verifica se a key existe:

```cpp
/**
    * 是否包含key
    * @param key
    * @return
    */
bool contains(Key key) {
    return hashtable[hashFunc(key)] == NULL || this->hashtable[hashFunc(key)]->count(key) == 0 ? false : true;
}
```

> Obter o size

```cpp
/**
* 获取哈希表元素个数
* @return
*/
int getSize() {
    return size;
}
```

> Capacidade máxima e capacidade mínima

```cpp
/**
    * 最大容量
    * @return
    */
Value maxCapacity() {
    return M * upperTol;
}

/**
    * 最小容量
    * @return
    */
Value minCapacity() {
    return M * lowerTol;
}
```

> Função resize

Completa o ajuste dinâmico da memória: copia o conteúdo da memória original para o espaço recém-alocado e libera o espaço original!

```cpp
/**
* 动态调整内存,保证时间复杂度O(1)查找
* 把扩容后的操作,平摊到前面每次操作,时间复杂度O(2),那就是O(1)了
* @param newM
*/
void resize(int newM) {
    cout << "resize " << newM << endl;
    map<Key, Value> **newHashTable = new map<Key, Value> *[newM];
    for (int i = 0; i < newM; i++) {
        newHashTable[i] = new map<Key, Value>;
    }
    int oldM = M;
    this->M = newM;
    for (int i = 0; i < oldM; i++) {
        map<Key, Value> m = *(hashtable[i]);
        for (auto p:m)
            newHashTable[hashFunc(p.first)]->insert(make_pair(p.first, p.second));
    }

    free(oldM);
    this->hashtable = newHashTable;
}

```

> Sobrecarga do operador<<

Declaração:
```cpp
private:
    template<typename K, typename V>
    // 重载<<操作符
    friend ostream &operator<<(ostream &out, HashTable<K, V> &hashTable);
```
Definição:
```cpp
template<typename K, typename V>
ostream &operator<<(ostream &out, HashTable<K, V> &hashTable) {
    hashTable.print();
    return out;
}
```

Com isso, a tabela hash acima está completa; agora vamos testar:


```cpp
#include "hash.h"
#include <vector>
int main() {

    vector<string> words{"java", "c++", "c", "c++", "c#", "python", "ruby", "python",
                         "c", "c", "c++", "java", "c++", "rust", "python"};
    HashTable<string, int> ht(1);
    for (string word : words) {
        if (ht.contains(word)) {
            ht.set(word, ht.get(word) + 1);
        } else {
            ht.add(word, 1);
        }
    }
    cout<<ht;
    cout<<"size="<<ht.getSize()<<",maxCapacity="<<ht.maxCapacity()<<",minCapacity="<<ht.minCapacity()<<endl;
    string w="c++";
    ht.remove(w);
    if (ht.contains(w))
        cout << "" << w << ": " << ht.get(w) << endl;
    else
        cout << "No word " << w << " in words" << endl;
    cout<<ht;
    ht.remove("c#");
    ht.remove("java");
    ht.remove("c");
    cout<<"size="<<ht.getSize()<<",maxCapacity="<<ht.maxCapacity()<<",minCapacity="<<ht.minCapacity()<<endl;
    cout<<ht;

    return 0;
}
```

Resultado da saída:
```cpp
resize 2
resize 4
{c#:1,java:2,ruby:1,c:3,rust:1,python:3,c++:4}
size=7,maxCapacity=12,minCapacity=4
No word c++ in words
{c#:1,java:2,ruby:1,c:3,rust:1,python:3}
resize 2
size=3,maxCapacity=6,minCapacity=2
{python:3,ruby:1,rust:1}
```
Com isso, completamos uma tabela hash simples.

## 1. Otimizando a tabela hash

Na versão gcc 2.9, a tabela hash subjacente ajustava dinamicamente a capacidade usando números primos; a otimização aqui parte dessa ideia:

Acrescente o array abaixo no início da classe:

```cpp
// 素数数组
const vector<int> capacity = {53, 97, 193, 389, 769, 1543, 3079, 6151, 12289, 24593, 49157, 98317,
                                196613, 393241, 786433, 1572869, 3145739, 6291469, 12582917, 25165843,
                                50331653, 100663319, 201326611, 402653189, 805306457, 1610612741};

```
Remova o construtor com parâmetros e altere o construtor padrão para:

```cpp
/**
* 默认构造
* @param M
*/
HashTable()  {
    M = capacity[capacityIndex], size = 0;
    // 这里的括号是为了初始化为0,这就可以不用写下面的代码,当然在后面add之类的操作,就不需要动态分配内存.
    // this->hashtable = new map<Key, Value> *[M]();
    this->hashtable = new map<Key, Value> *[M];
    for (int i = 0; i < M; i++) {
        this->hashtable[i] = new map<Key, Value>;
    }
}
```
Modifique a função add:
após size++, adicione o código abaixo:
```cpp
if (size >= maxCapacity() && capacityIndex + 1 < capacity.size()) {
    capacityIndex++;
    resize(capacity[M]);
}
```
A cada resize, pegue o valor de capacity.

> Modificação da função remove

Após size--, altere para:

```cpp
if (size < minCapacity() && capacityIndex - 1 >= 0) {
    capacityIndex--;
    resize(capacityIndex);
}
```

Com isso, a tabela hash está completa! O código de teste é o mesmo acima.
